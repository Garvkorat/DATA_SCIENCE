import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../services/apiClient.js";

const emptyForm = { name: "", description: "" };
export default function TeamsPage() {
 const [teams,setTeams]=useState([]),[users,setUsers]=useState([]),[selected,setSelected]=useState("");
 const [form,setForm]=useState(emptyForm),[editing,setEditing]=useState(false);
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const [teamResponse,userResponse]=await Promise.all([apiClient.get("/teams"),apiClient.get("/users")]);
   const nextTeams=teamResponse.data.data.teams||[];
   setTeams(nextTeams);setUsers(userResponse.data.data.users||[]);
   setSelected(current=>nextTeams.some(t=>String(t._id)===current)?current:(nextTeams[0]?String(nextTeams[0]._id):""));
  }catch(e){setError(e.response?.data?.message||"Unable to load teams and users.");}
  finally{setLoading(false);}
 },[]);
 useEffect(()=>{void load();},[load]);
 const current=teams.find(t=>String(t._id)===selected);
 const members=useMemo(()=>users.filter(u=>String(u.teamId||"")===selected),[users,selected]);
 const eligible=useMemo(()=>users.filter(u=>u.isActive&&["Sales Manager","Sales Representative"].includes(u.role)&&!u.teamId),[users]);
 async function saveTeam(e){
  e.preventDefault();setBusy(true);setError("");setMessage("");
  try{
   if(editing&&current) await apiClient.patch("/teams/"+current._id,form);
   else {const r=await apiClient.post("/teams",form);setSelected(String(r.data.data.team._id));}
   setForm(emptyForm);setEditing(false);setMessage(editing?"Team details updated.":"Team created.");await load();
  }catch(e){setError(e.response?.data?.message||"Unable to save team.");}
  finally{setBusy(false);}
 }
 function editTeam(){if(!current)return;setForm({name:current.name,description:current.description||""});setEditing(true);}
 async function toggleTeam(){if(!current)return;setBusy(true);setError("");setMessage("");try{await apiClient.patch("/teams/"+current._id,{isActive:!current.isActive});setMessage(current.isActive?"Team deactivated.":"Team activated.");await load();}catch(e){setError(e.response?.data?.message||"Unable to update team.");}finally{setBusy(false);}}
 async function membership(user,add){if(!current)return;setBusy(true);setError("");setMessage("");try{const url="/teams/"+current._id+"/members/"+user.id; if(add)await apiClient.put(url);else await apiClient.delete(url);setMessage(add?user.name+" added to team.":user.name+" removed from team.");await load();}catch(e){setError(e.response?.data?.message||"Unable to update team membership.");}finally{setBusy(false);}}
 return <main className="container wide-container">
  <div className="page-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>Sales teams</h1><p className="intro">Organise Sales Managers and Sales Representatives into teams. Membership changes also synchronise sales-record ownership scopes.</p></div><Link className="secondary-button" to="/admin/users">← User management</Link></div>
  {error&&<p className="error" role="alert">{error}</p>}{message&&<p className="success" role="status">{message}</p>}
  <section className="teams-layout">
   <div className="status-card"><div className="section-heading"><h2>Teams</h2><span>{teams.length} total</span></div>
    {loading?<p>Loading teams…</p>:teams.length===0?<p className="note">No teams yet. Create your first sales team.</p>:<div className="teams-list">{teams.map(team=><button key={team._id} className={"team-select "+(selected===String(team._id)?"active":"")} onClick={()=>{setSelected(String(team._id));setEditing(false);setForm(emptyForm);}}><span><b>{team.name}</b><small>{team.isActive?"Active":"Inactive"} · {team.activeMemberCount||0} active members</small></span><span>→</span></button>)}</div>}
   </div>
   <div className="status-card"><h2>{editing?"Edit team": "Create a team"}</h2><form onSubmit={saveTeam}><label>Team name<input required minLength="2" maxLength="80" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. West Region Sales"/></label><label>Description<textarea maxLength="500" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="What does this team handle?"/></label><div className="form-actions"><button disabled={busy}>{busy?"Saving…":editing?"Save changes":"Create team"}</button>{editing&&<button type="button" className="secondary-button" onClick={()=>{setEditing(false);setForm(emptyForm);}}>Cancel</button>}</div></form></div>
  </section>
  {current&&<section className="status-card teams-members"><div className="section-heading"><div><p className="eyebrow">TEAM DETAILS</p><h2>{current.name}</h2><p className="note">{current.description||"No description provided."}</p></div><div className="form-actions"><button className="secondary-button" onClick={editTeam}>Edit</button><button className="secondary-button" disabled={busy||Boolean(current.isActive&&members.length)} onClick={toggleTeam}>{current.isActive?"Deactivate":"Activate"}</button></div></div>
   {current.isActive&&<><h3>Add a team member</h3><div className="team-member-add">{eligible.length?eligible.map(user=><div key={user.id}><span><b>{user.name}</b><small>{user.email} · {user.role}</small></span><button className="secondary-button" disabled={busy} onClick={()=>membership(user,true)}>Add</button></div>):<p className="note">No unassigned active Sales Managers or Sales Representatives are available.</p>}</div></>}
   <h3>Current members ({members.length})</h3>{members.length?<div className="table-scroll"><table className="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>{members.map(user=><tr key={user.id}><td>{user.name}</td><td>{user.email}</td><td>{user.role}</td><td>{user.isActive?"Active":"Inactive"}</td><td><button className="secondary-button" disabled={busy} onClick={()=>membership(user,false)}>Remove</button></td></tr>)}</tbody></table></div>:<p className="empty-state">No members assigned to this team.</p>}
  </section>}
 </main>;
}
