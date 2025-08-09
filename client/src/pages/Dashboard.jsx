import React, { useEffect, useState } from 'react'
import { api } from '../api'
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const [cands, setCands] = useState([])
  const [interviews, setInterviews] = useState([])
  const [form, setForm] = useState({ name:'', email:'', role:'' })
  const [sched, setSched] = useState({ candidateId:'', datetime:'', notes:'' })

  async function load() {
    const [cRes, iRes] = await Promise.all([api.get('/api/candidates'), api.get('/api/interviews')])
    setCands(cRes.data); setInterviews(iRes.data)
  }
  useEffect(() => { load() }, [])

  async function addCandidate(e) {
    e.preventDefault()
    if (!form.name || !form.email) return
    await api.post('/api/candidates', form)
    setForm({ name:'', email:'', role:'' })
    load()
  }

  async function schedule(e) {
    e.preventDefault()
    if (!sched.candidateId || !sched.datetime) return
    const { data } = await api.post('/api/interviews', sched)
    setSched({ candidateId:'', datetime:'', notes:'' })
    load()
    alert('Interview scheduled. Share this link: ' + window.location.origin + '/room/' + data.roomId)
  }

  return (
    <div className="grid" style={{gridTemplateColumns:'1fr 1fr'}}>
      <section className="card">
        <h3>Registered Candidates</h3>
        <table className="table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
          <tbody>
            {cands.map(c => <tr key={c.id}><td>{c.name}</td><td>{c.email}</td><td><span className="badge">{c.role}</span></td></tr>)}
          </tbody>
        </table>
        <h4 style={{marginTop:12}}>Add Candidate</h4>
        <form className="grid" onSubmit={addCandidate}>
          <input className="input" placeholder="Name" value={form.name} onChange={e=>setForm({...form, name:e.target.value})}/>
          <input className="input" placeholder="Email" value={form.email} onChange={e=>setForm({...form, email:e.target.value})}/>
          <input className="input" placeholder="Role" value={form.role} onChange={e=>setForm({...form, role:e.target.value})}/>
          <button className="btn" type="submit">Add</button>
        </form>
      </section>

      <section className="card">
        <h3>Schedule Interview</h3>
        <form className="grid" onSubmit={schedule}>
          <select className="select" value={sched.candidateId} onChange={e=>setSched({...sched, candidateId:e.target.value})}>
            <option value="">Select Candidate</option>
            {cands.map(c => <option key={c.id} value={c.id}>{c.name} — {c.role}</option>)}
          </select>
          <input className="input" type="datetime-local" value={sched.datetime} onChange={e=>setSched({...sched, datetime:e.target.value})}/>
          <input className="input" placeholder="Notes (optional)" value={sched.notes} onChange={e=>setSched({...sched, notes:e.target.value})}/>
          <button className="btn" type="submit">Create & Get Room Link</button>
        </form>

        <h4 style={{marginTop:12}}>Upcoming Interviews</h4>
        <table className="table">
          <thead><tr><th>Candidate</th><th>Date/Time</th><th>Room</th><th></th></tr></thead>
          <tbody>
            {interviews.map(iv => {
              const cand = cands.find(c => c.id === iv.candidateId)
              return <tr key={iv.id}>
                <td>{cand ? cand.name : iv.candidateId}</td>
                <td>{new Date(iv.datetime).toLocaleString()}</td>
                <td><span className="badge">{iv.roomId}</span></td>
                <td><Link className="btn secondary" to={`/room/${iv.roomId}`}>Start Call</Link></td>
              </tr>
            })}
          </tbody>
        </table>
      </section>
    </div>
  )
}
