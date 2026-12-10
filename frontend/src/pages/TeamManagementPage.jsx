import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../services/apiClient.js";

const eligibleRoles = ["Sales Manager", "Sales Representative"];

export default function TeamManagementPage() {
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: "", description: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [teamResponse, userResponse] = await Promise.all([
        apiClient.get("/teams"),
        apiClient.get("/users?limit=50")
      ]);
      setTeams(teamResponse.data.data.teams);
      setUsers(userResponse.data.data.users);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load teams and users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function createTeam(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await apiClient.post("/teams", form);
      setForm({ name: "", description: "" });
      setMessage("Team created.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to create team.");
    } finally {
      setSaving(false);
    }
  }

  function updateDraft(teamId, patch) {
    setTeams(current => current.map(team => team._id === teamId ? { ...team, ...patch } : team));
  }

  async function saveTeam(team) {
    setError("");
    setMessage("");
    try {
      await apiClient.patch("/teams/" + team._id, {
        name: team.name,
        description: team.description,
        isActive: team.isActive
      });
      setMessage("Team updated.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update team.");
    }
  }

  async function changeMemberTeam(user, nextTeamId) {
    setError("");
    setMessage("");
    try {
      if (nextTeamId) {
        await apiClient.put("/teams/" + nextTeamId + "/members/" + user.id);
      } else if (user.teamId) {
        await apiClient.delete("/teams/" + user.teamId + "/members/" + user.id);
      }
      setMessage("Team membership updated.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update team membership.");
    }
  }

  return <main className="container wide-container">
    <div className="page-heading">
      <div>
        <p className="eyebrow">MARKETPULSE · ADMINISTRATION</p>
        <h1>Team management</h1>
        <p className="intro">Create sales teams and assign managers and representatives. Team membership controls sales record visibility.</p>
      </div>
      <Link className="secondary-button" to="/admin/users">User management</Link>
    </div>

    <section className="status-card">
      <h2>Create team</h2>
      <form onSubmit={createTeam}>
        <label>Team name
          <input required minLength="2" maxLength="80" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} />
        </label>
        <label>Description
          <textarea maxLength="500" value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} />
        </label>
        <button disabled={saving}>{saving ? "Creating…" : "Create team"}</button>
      </form>
    </section>

    {message && <p className="success" role="status">{message}</p>}
    {error && <p className="error" role="alert">{error}</p>}

    {loading ? <section className="status-card">Loading teams…</section> : <>
      <h2>Teams</h2>
      {!teams.length && <p className="empty-state">No teams created yet.</p>}
      <div className="user-list">
        {teams.map(team => <article className="status-card" key={team._id}>
          <label>Team name
            <input value={team.name} onChange={event => updateDraft(team._id, { name: event.target.value })} />
          </label>
          <label>Description
            <textarea value={team.description || ""} onChange={event => updateDraft(team._id, { description: event.target.value })} />
          </label>
          <label className="inline-check">
            <input type="checkbox" checked={team.isActive} onChange={event => updateDraft(team._id, { isActive: event.target.checked })} />
            Active
          </label>
          <p>{team.activeMemberCount} active member(s)</p>
          <button onClick={() => saveTeam(team)}>Save team</button>
        </article>)}
      </div>

      <h2>Team membership</h2>
      <p className="note">Only active Sales Managers and Sales Representatives can be assigned. Admin and Marketing Manager accounts remain outside sales teams.</p>
      <div className="table-scroll">
        <table className="data-table">
          <thead><tr><th>User</th><th>Role</th><th>Team</th></tr></thead>
          <tbody>
            {users.filter(user => eligibleRoles.includes(user.role)).map(user => <tr key={user.id}>
              <td><strong>{user.name}</strong><small>{user.email}{!user.isActive ? " · Inactive" : ""}</small></td>
              <td>{user.role}</td>
              <td>
                <select aria-label={"Team for " + user.name} value={user.teamId || ""} disabled={!user.isActive} onChange={event => changeMemberTeam(user, event.target.value)}>
                  <option value="">No team</option>
                  {teams.filter(team => team.isActive).map(team => <option key={team._id} value={team._id}>{team.name}</option>)}
                </select>
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </>}
  </main>;
}
