import { useMemo, useState } from 'react'
import './App.css'

type Role = 'CANDIDATE' | 'EMPLOYER' | 'ADMIN'
type AuthMode = 'login' | 'register'

interface Job {
  id: string
  title: string
  description: string
  status: string
  requiredSkills: string[]
}

interface Challenge {
  id: string
  title: string
  difficulty: string
  problemStatement: string
  tags: string[]
}

interface CandidateMatch {
  candidateId: string
  name: string
  email: string
  matchScore: number
  skills: string[]
}

interface AuthResponse {
  token: string
  user: {
    id: string
    email: string
    role: Role
  }
}

const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

const demoUsers: Record<Role, { email: string; password: string; fullName: string }> = {
  ADMIN: { email: 'admin@portal.local', password: 'Admin@12345', fullName: 'Admin' },
  EMPLOYER: { email: 'employer@portal.local', password: 'Employer@123', fullName: 'Employer' },
  CANDIDATE: { email: 'candidate@portal.local', password: 'Candidate@123', fullName: 'Candidate' },
}

function App() {
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [auth, setAuth] = useState<AuthResponse | null>(null)
  const [email, setEmail] = useState('admin@portal.local')
  const [password, setPassword] = useState('Admin@12345')
  const [fullName, setFullName] = useState('')
  const [registerRole, setRegisterRole] = useState<Role>('CANDIDATE')
  const [result, setResult] = useState('')
  const [isAuthLoading, setIsAuthLoading] = useState(false)

  const [jobTitle, setJobTitle] = useState('Frontend Engineer')
  const [jobDescription, setJobDescription] = useState('Build scalable web interfaces and collaborate with backend teams.')
  const [jobSkills, setJobSkills] = useState('React, TypeScript, Testing')
  const [jobIdForMatch, setJobIdForMatch] = useState('')
  const [employerStatus, setEmployerStatus] = useState('')

  const [challengeId, setChallengeId] = useState('')
  const [submissionCode, setSubmissionCode] = useState('function solve() { return true; }')
  const [submissionScore, setSubmissionScore] = useState(85)

  const [adminJobId, setAdminJobId] = useState('')
  const [employerJobs, setEmployerJobs] = useState<Job[]>([])
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [candidateMatches, setCandidateMatches] = useState<CandidateMatch[]>([])
  const [pendingJobs, setPendingJobs] = useState<Job[]>([])
  const [analytics, setAnalytics] = useState<Record<string, unknown> | null>(null)
  const [newChallengeTitle, setNewChallengeTitle] = useState('Array Pair Sum')
  const [newChallengeDifficulty, setNewChallengeDifficulty] = useState('Easy')
  const [newChallengeStatement, setNewChallengeStatement] = useState('Return whether any two values sum to the target number.')
  const [newChallengeTags, setNewChallengeTags] = useState('arrays, problem-solving')

  const token = auth?.token
  const authHeader = useMemo(() => {
    return token ? { Authorization: `Bearer ${token}` } : undefined
  }, [token])

  function fromCsv(value: string) {
    return value.split(',').map((item) => item.trim()).filter(Boolean)
  }

  function toCsv(values: string[]) {
    return values.join(', ')
  }

  function loadDemoUser(role: Role) {
    const account = demoUsers[role]
    setEmail(account.email)
    setPassword(account.password)
    setFullName(account.fullName)
    setAuthMode('login')
  }

  function logout() {
    setAuth(null)
    setEmployerJobs([])
    setChallenges([])
    setCandidateMatches([])
    setPendingJobs([])
    setAnalytics(null)
    setResult('Logged out.')
  }

  async function loadEmployerDashboard() {
    const jobs = await request('/employer/jobs', 'GET')
    setEmployerJobs(jobs)
    if (Array.isArray(jobs) && jobs.length > 0) {
      setJobIdForMatch(jobs[0].id)
    }
  }

  async function loadCandidateDashboard() {
    const data = await request('/challenges', 'GET')
    setChallenges(data)
    if (Array.isArray(data) && data.length > 0) {
      setChallengeId(data[0].id)
    }
  }

  async function loadAdminDashboard() {
    const [jobs, analyticsData] = await Promise.all([
      request('/admin/jobs/pending', 'GET'),
      request('/admin/analytics', 'GET'),
    ])

    setPendingJobs(jobs)
    setAnalytics(analyticsData)
    if (Array.isArray(jobs) && jobs.length > 0) {
      setAdminJobId(jobs[0].id)
    }
  }

  async function createChallenge() {
    try {
      const data = await request('/challenges', 'POST', {
        title: newChallengeTitle,
        problemStatement: newChallengeStatement,
        difficulty: newChallengeDifficulty,
        tags: fromCsv(newChallengeTags),
      })
      setResult(`Challenge published: ${data.title}`)
      await loadCandidateDashboard()
    } catch (error) {
      setResult((error as Error).message)
    }
  }

  async function request(path: string, method: string, body?: unknown) {
    const response = await fetch(`${apiBase}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(authHeader || {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })

    const data = await response.json()
    if (!response.ok) {
      if (data.fieldErrors) {
        const msgs = Object.entries(data.fieldErrors as Record<string, string[]>)
          .map(([field, errors]) => `${field}: ${errors.join(', ')}`)
          .join(' | ')
        throw new Error(msgs || 'Validation failed')
      }
      throw new Error(data.message || JSON.stringify(data))
    }
    return data
  }

  async function onRegister() {
    if (!fullName.trim()) {
      return
    }

    setIsAuthLoading(true)
    try {
      const data = await request('/auth/register', 'POST', {
        email,
        password,
        fullName,
        role: registerRole,
      })
      setAuth(data)
      setResult('Registered and logged in successfully.')
    } catch (error) {
      setResult((error as Error).message)
    } finally {
      setIsAuthLoading(false)
    }
  }

  async function onLogin() {
    if (!email.trim() || !password.trim()) {
      return
    }

    setIsAuthLoading(true)
    try {
      const data = await request('/auth/login', 'POST', { email, password })
      setAuth(data)
      setResult('Logged in successfully.')
      if (data.user.role === 'EMPLOYER') {
        await loadEmployerDashboard()
      }
      if (data.user.role === 'CANDIDATE') {
        await loadCandidateDashboard()
      }
      if (data.user.role === 'ADMIN') {
        await loadAdminDashboard()
      }
    } catch (error) {
      setResult((error as Error).message)
    } finally {
      setIsAuthLoading(false)
    }
  }

  async function createJob() {
    setEmployerStatus('Posting job...')
    try {
      const data = await request('/employer/jobs', 'POST', {
        title: jobTitle,
        description: jobDescription,
        requiredSkills: jobSkills.split(',').map((s) => s.trim()).filter(Boolean),
      })
      setJobIdForMatch(data.id)
      await loadEmployerDashboard()
      setEmployerStatus(`Posted successfully: ${data.title}`)
      setResult(`Job created: ${data.id}`)
    } catch (error) {
      setEmployerStatus((error as Error).message)
      setResult((error as Error).message)
    }
  }

  async function fetchMatches() {
    try {
      const data = await request(`/employer/jobs/${jobIdForMatch}/matches`, 'GET')
      setCandidateMatches(data.candidates || [])
      setResult(JSON.stringify(data, null, 2))
    } catch (error) {
      setResult((error as Error).message)
    }
  }

  async function fetchChallenges() {
    try {
      await loadCandidateDashboard()
      setResult('Challenges loaded.')
    } catch (error) {
      setResult((error as Error).message)
    }
  }

  async function submitChallenge() {
    try {
      const data = await request('/challenges/submit', 'POST', {
        challengeId,
        code: submissionCode,
        score: submissionScore,
      })
      setResult(`Submission saved: ${data.id}`)
    } catch (error) {
      setResult((error as Error).message)
    }
  }

  async function moderateJob(status: 'APPROVED' | 'REJECTED') {
    try {
      const data = await request(`/admin/jobs/${adminJobId}/moderate`, 'PATCH', { status })
      setResult(`Job moderation updated to ${data.status}`)
      await loadAdminDashboard()
    } catch (error) {
      setResult((error as Error).message)
    }
  }

  async function fetchAnalytics() {
    try {
      await loadAdminDashboard()
      setResult('Analytics refreshed.')
    } catch (error) {
      setResult((error as Error).message)
    }
  }

  if (!auth) {
    return (
      <main className="layout auth-layout">
        <section className="hero">
          <h1>TalentBridge</h1>
          <h2>One portal, three perspectives.</h2>
          <p>Sign in and step into a workspace built for you — whether you're hunting for talent, chasing opportunity, or keeping things running.</p>
        </section>

        <section className="card auth-card">
          <div className="segmented">
            <button type="button" className={authMode === 'login' ? 'active-tab' : 'secondary'} onClick={() => setAuthMode('login')}>
              Login
            </button>
            <button type="button" className={authMode === 'register' ? 'active-tab' : 'secondary'} onClick={() => setAuthMode('register')}>
              Register
            </button>
          </div>

          <div className="demo-row">
            <button type="button" className="secondary" onClick={() => loadDemoUser('ADMIN')}>Admin</button>
            <button type="button" className="secondary" onClick={() => loadDemoUser('EMPLOYER')}>Employer</button>
            <button type="button" className="secondary" onClick={() => loadDemoUser('CANDIDATE')}>Candidate</button>
          </div>

          <div className="grid">
            {authMode === 'register' ? (
              <>
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" autoComplete="name" />
                <select value={registerRole} onChange={(e) => setRegisterRole(e.target.value as Role)}>
                  <option value="CANDIDATE">Candidate</option>
                  <option value="EMPLOYER">Employer</option>
                </select>
              </>
            ) : null}
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" autoComplete="email" />
            <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" autoComplete="current-password" />
            <button type="button" onClick={authMode === 'login' ? onLogin : onRegister} disabled={isAuthLoading}>
              {isAuthLoading ? 'Working...' : authMode === 'login' ? 'Login' : 'Create account'}
            </button>
          </div>

        </section>
      </main>
    )
  }

  return (
    <main className="layout">
      <header className="hero app-hero">
        <div>
          <p className="tag">Logged in as {auth.user.role}</p>
          <h1>{auth.user.email}</h1>
          <p>Only the actions for your role are shown below.</p>
        </div>
        <div className="actions">
          {auth.user.role === 'CANDIDATE' ? <button type="button" className="secondary" onClick={fetchChallenges}>Refresh</button> : null}
          {auth.user.role === 'EMPLOYER' ? <button type="button" className="secondary" onClick={loadEmployerDashboard}>Refresh</button> : null}
          {auth.user.role === 'ADMIN' ? <button type="button" className="secondary" onClick={fetchAnalytics}>Refresh</button> : null}
          <button type="button" onClick={logout}>Logout</button>
        </div>
      </header>

      {auth.user.role === 'CANDIDATE' ? (
        <section className="dashboard-grid">
          <article className="card">
            <h2>Available Challenges</h2>
            <select value={challengeId} onChange={(e) => setChallengeId(e.target.value)}>
              <option value="">Select a challenge</option>
              {challenges.map((challenge) => (
                <option key={challenge.id} value={challenge.id}>
                  {challenge.title} ({challenge.difficulty})
                </option>
              ))}
            </select>
            <textarea value={submissionCode} onChange={(e) => setSubmissionCode(e.target.value)} rows={6} placeholder="Paste your answer" />
            <input value={submissionScore} onChange={(e) => setSubmissionScore(Number(e.target.value))} type="number" min={0} max={100} />
            <button type="button" className="secondary" onClick={submitChallenge} disabled={!challengeId}>Submit Challenge</button>
            <ul className="simple-list">
              {challenges.length === 0 ? <li>No challenges loaded.</li> : null}
              {challenges.map((challenge) => (
                <li key={challenge.id}>{challenge.title} • {challenge.difficulty}</li>
              ))}
            </ul>
          </article>
        </section>
      ) : null}

      {auth.user.role === 'EMPLOYER' ? (
        <section className="dashboard-grid">
          <article className="card">
            <h2>Post Job</h2>
            <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Job title" />
            <textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} rows={4} placeholder="Job description" />
            <input value={jobSkills} onChange={(e) => setJobSkills(e.target.value)} placeholder="Required skills, comma separated" />
            <button type="button" onClick={createJob}>Post Job</button>
            {employerStatus ? <p className="muted">{employerStatus}</p> : null}
          </article>

          <article className="card">
            <h2>My Jobs</h2>
            <select value={jobIdForMatch} onChange={(e) => setJobIdForMatch(e.target.value)}>
              <option value="">Select a job</option>
              {employerJobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} ({job.status})
                </option>
              ))}
            </select>
            <button type="button" className="secondary" onClick={fetchMatches} disabled={!jobIdForMatch}>Find Candidate Matches</button>
            <ul className="simple-list">
              {employerJobs.length === 0 ? <li>No jobs yet.</li> : null}
              {employerJobs.map((job) => (
                <li key={job.id}>{job.title} • {job.status} • {toCsv(job.requiredSkills)}</li>
              ))}
            </ul>
          </article>

          <article className="card">
            <h2>Matches</h2>
            <ul className="simple-list">
              {candidateMatches.length === 0 ? <li>No candidate matches loaded.</li> : null}
              {candidateMatches.map((candidate) => (
                <li key={candidate.candidateId}>{candidate.name} • {candidate.matchScore}% • {toCsv(candidate.skills)}</li>
              ))}
            </ul>
          </article>
        </section>
      ) : null}

      {auth.user.role === 'ADMIN' ? (
        <section className="dashboard-grid">
          <article className="card">
            <h2>Pending Jobs</h2>
            <select value={adminJobId} onChange={(e) => setAdminJobId(e.target.value)}>
              <option value="">Select pending job</option>
              {pendingJobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} ({job.status})
                </option>
              ))}
            </select>
            <div className="actions">
              <button type="button" onClick={() => moderateJob('APPROVED')} disabled={!adminJobId}>Approve</button>
              <button type="button" className="secondary" onClick={() => moderateJob('REJECTED')} disabled={!adminJobId}>Reject</button>
            </div>
            <ul className="simple-list">
              {pendingJobs.length === 0 ? <li>No pending jobs.</li> : null}
              {pendingJobs.map((job) => (
                <li key={job.id}>{job.title} • {job.status}</li>
              ))}
            </ul>
          </article>

          <article className="card">
            <h2>Publish Challenge</h2>
            <input value={newChallengeTitle} onChange={(e) => setNewChallengeTitle(e.target.value)} placeholder="Challenge title" />
            <select value={newChallengeDifficulty} onChange={(e) => setNewChallengeDifficulty(e.target.value)}>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <textarea value={newChallengeStatement} onChange={(e) => setNewChallengeStatement(e.target.value)} rows={5} placeholder="Problem statement" />
            <input value={newChallengeTags} onChange={(e) => setNewChallengeTags(e.target.value)} placeholder="Tags, comma separated" />
            <button type="button" onClick={createChallenge}>Publish Challenge</button>
          </article>

          <article className="card">
            <h2>Analytics</h2>
            <pre>{analytics ? JSON.stringify(analytics, null, 2) : 'No analytics loaded.'}</pre>
          </article>
        </section>
      ) : null}

      <section className="card">
        <h2>Activity</h2>
        <pre>{result || 'No actions yet.'}</pre>
      </section>
    </main>
  )
}

export default App
