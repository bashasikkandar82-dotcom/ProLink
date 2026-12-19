import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { MapPin, Pencil, Plus, Trash2, MessageSquareText, UserPlus, Check, Camera, FolderKanban, ExternalLink, Award } from "lucide-react";
import Avatar from "../components/Avatar";
import Modal from "../components/Modal";
import PostCard from "../components/PostCard";
import AnalyticsPanel from "../components/AnalyticsPanel";
import ProfileStrength from "../components/ProfileStrength";
import { useApp } from "../context/AppContext";

export default function Profile() {
  const { id } = useParams();
  const {
    users, currentUser, posts, updateProfile, addExperience, deleteExperience,
    addEducation, deleteEducation, addSkill, removeSkill, endorseSkill,
    getConnectionStatus, sendConnectionRequest, withdrawConnectionRequest, removeConnection,
    getPublicProfile, addProject, deleteProject, addCertification, deleteCertification,
    getAnalytics,
  } = useApp();

  const isOwnProfile = id === "me" || !id;
  const [publicProfile, setPublicProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");
  const [analyticsVersion, setAnalyticsVersion] = useState(0);

  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => {
      if (!mounted) return;
      if (isOwnProfile || !id || id === currentUser?._id) {
        setPublicProfile(null);
        setProfileLoading(false);
        return;
      }
      setProfileLoading(true);
      getPublicProfile(id)
        .then((data) => { if (mounted) setPublicProfile(data); })
        .catch(() => { if (mounted) setPublicProfile(null); })
        .finally(() => { if (mounted) setProfileLoading(false); });
    });
    return () => { mounted = false; };
  }, [id, isOwnProfile, currentUser?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let mounted = true;
    queueMicrotask(() => {
      if (!mounted || !isOwnProfile || !currentUser?._id) return;
      setAnalyticsLoading(true);
      setAnalyticsError("");
      getAnalytics()
        .then((data) => { if (mounted) setAnalytics(data); })
        .catch((err) => { if (mounted) setAnalyticsError(err.message || "Could not load analytics."); })
        .finally(() => { if (mounted) setAnalyticsLoading(false); });
    });
    return () => { mounted = false; };
  }, [isOwnProfile, currentUser?._id, analyticsVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  const profileUser = isOwnProfile
    ? currentUser
    : (publicProfile || users.find((u) => u._id === id));
  const isMe = profileUser?._id === currentUser?._id;
  const status = profileUser ? getConnectionStatus(profileUser._id) : "none";

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [expOpen, setExpOpen] = useState(false);
  const [eduOpen, setEduOpen] = useState(false);
  const [skillOpen, setSkillOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: "", headline: "", location: "", bio: "" });
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [expForm, setExpForm] = useState({ title: "", company: "", location: "", startDate: "", endDate: "", description: "", employmentType: "Full-time" });
  const [eduForm, setEduForm] = useState({ school: "", degree: "", field: "", startYear: "", endYear: "", description: "" });
  const [skillName, setSkillName] = useState("");
  const [projectOpen, setProjectOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({ title: "", description: "", link: "" });
  const [certOpen, setCertOpen] = useState(false);
  const [certForm, setCertForm] = useState({ name: "", issuer: "", issuedDate: "", credentialId: "", link: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const userPosts = useMemo(
    () => posts.filter((p) => p.authorId === profileUser?._id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [posts, profileUser?._id]
  );

  if (!profileUser) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center shadow-sm">
          {profileLoading ? (
            <>
              <span className="inline-block w-6 h-6 border-2 border-slate-200 border-t-[#0a66c2] rounded-full animate-spin" />
              <p className="text-slate-600 mt-3">Loading profile...</p>
            </>
          ) : (
          <>
          <p className="font-semibold text-slate-900">Profile not found</p>
          <Link to="/" className="text-[#0a66c2] hover:underline mt-2 inline-block">Go back home</Link>
          </>
          )}
        </div>
      </div>
    );
  }

  const openEditProfile = () => {
    setError("");
    setAvatarFile(null);
    setCoverFile(null);
    setProfileForm({ name: profileUser.name || "", headline: profileUser.headline || "", location: profileUser.location || "", bio: profileUser.bio || "" });
    setEditProfileOpen(true);
  };

  const openStrengthSection = (key) => {
    setError("");
    if (key === "about") openEditProfile();
    else if (key === "experience") setExpOpen(true);
    else if (key === "education") setEduOpen(true);
    else if (key === "skills") setSkillOpen(true);
    else if (key === "certifications") setCertOpen(true);
  };

  const wrapSave = async (fn, close) => {
    setError("");
    setSaving(true);
    try {
      await fn();
      setAnalyticsVersion((v) => v + 1);
      if (close) close();
    } catch (err) {
      setError(err.message || "Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  const submitProfile = (e) => { e.preventDefault(); return wrapSave(async () => {
    if (!profileForm.name.trim()) throw new Error("Name is required.");
    await updateProfile({ ...profileForm, avatarFile, coverFile });
    setEditProfileOpen(false);
  }, () => setEditProfileOpen(false)); };

  const submitExp = (e) => { e.preventDefault(); return wrapSave(async () => {
    if (!expForm.title.trim() || !expForm.company.trim()) throw new Error("Title and company are required.");
    await addExperience(expForm);
    setExpForm({ title: "", company: "", location: "", startDate: "", endDate: "", description: "", employmentType: "Full-time" });
    setExpOpen(false);
  }, () => setExpOpen(false)); };

  const submitEdu = (e) => { e.preventDefault(); return wrapSave(async () => {
    if (!eduForm.school.trim()) throw new Error("School is required.");
    await addEducation(eduForm);
    setEduForm({ school: "", degree: "", field: "", startYear: "", endYear: "", description: "" });
    setEduOpen(false);
  }, () => setEduOpen(false)); };

  const submitSkill = (e) => { e.preventDefault(); return wrapSave(async () => {
    if (!skillName.trim()) return;
    await addSkill(skillName);
    setSkillName("");
    setSkillOpen(false);
  }, () => setSkillOpen(false)); };

  const submitProject = (e) => { e.preventDefault(); return wrapSave(async () => {
    if (!projectForm.title.trim()) return;
    await addProject(projectForm);
    setProjectForm({ title: "", description: "", link: "" });
    setProjectOpen(false);
  }, () => setProjectOpen(false)); };

  const submitCertification = (e) => { e.preventDefault(); return wrapSave(async () => {
    if (!certForm.name.trim()) throw new Error("Certification name is required.");
    await addCertification(certForm);
    setCertForm({ name: "", issuer: "", issuedDate: "", credentialId: "", link: "" });
    setCertOpen(false);
  }, () => setCertOpen(false)); };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 space-y-4">
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="relative">
          <div className="h-40 sm:h-52 bg-slate-200 bg-cover bg-center" style={{ backgroundImage: `url(${profileUser.coverPhoto || "/assets/covers/cover-1.svg"})` }} />
          {isMe && (
            <label className="absolute top-3 right-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/90 text-slate-700 text-xs font-semibold shadow cursor-pointer hover:bg-white">
              <Camera className="w-4 h-4" /> Edit cover
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) await wrapSave(() => updateProfile({ coverFile: file }));
                e.target.value = "";
              }} />
            </label>
          )}
        </div>
        <div className="px-5 sm:px-6 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-14 sm:-mt-16">
            <div className="relative w-fit">
              <Avatar user={profileUser} size="xl" className="ring-4 ring-white shadow-sm" />
              {isMe && (
                <label className="absolute bottom-1 right-1 p-1.5 rounded-full bg-white border border-slate-200 text-slate-700 shadow cursor-pointer hover:bg-slate-50" title="Edit profile picture">
                  <Camera className="w-4 h-4" />
                  <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) await wrapSave(() => updateProfile({ avatarFile: file }));
                    e.target.value = "";
                  }} />
                </label>
              )}
            </div>
            <div className="flex items-center gap-2 sm:pb-2">
              {isMe ? (
                <button type="button" onClick={openEditProfile} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#0a66c2] text-[#0a66c2] font-semibold text-sm hover:bg-[#eef5fc]">
                  <Pencil className="w-4 h-4" /> Edit profile
                </button>
              ) : (
                <>
                  {status === "connected" && (
                    <>
                      <Link to={`/messaging?user=${profileUser._id}`} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0a66c2] text-white font-semibold text-sm hover:bg-[#004182]">
                        <MessageSquareText className="w-4 h-4" /> Message
                      </Link>
                      <button type="button" onClick={() => removeConnection(profileUser._id)} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50">Remove</button>
                    </>
                  )}
                  {status === "none" && (
                    <button type="button" onClick={() => sendConnectionRequest(profileUser._id)} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0a66c2] text-white font-semibold text-sm hover:bg-[#004182]">
                      <UserPlus className="w-4 h-4" /> Connect
                    </button>
                  )}
                  {status === "pending_sent" && (
                    <button type="button" onClick={() => withdrawConnectionRequest(profileUser._id)} className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-400 text-slate-700 font-semibold text-sm hover:bg-slate-50">Pending</button>
                  )}
                  {status === "pending_received" && (
                    <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#eef5fc] text-[#0a66c2] font-semibold text-sm border border-[#bfdbfe]">Respond in My Network</span>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="mt-4">
            <h1 className="text-2xl font-semibold text-slate-900">{profileUser.name}</h1>
            <p className="text-slate-700 mt-1">{profileUser.headline}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
              <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{profileUser.location}</span>
              <Link to="/network" className="text-[#0a66c2] font-semibold hover:underline">{profileUser.connections?.length || 0} connections</Link>
            </div>
          </div>
        </div>
      </section>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      {isOwnProfile && (
        <AnalyticsPanel
          analytics={analytics}
          loading={analyticsLoading}
          error={analyticsError}
          onRetry={() => setAnalyticsVersion((v) => v + 1)}
        />
      )}

      <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-semibold text-slate-900">About</h2>
          {isMe && <button type="button" onClick={openEditProfile} className="p-2 rounded-full hover:bg-slate-100 text-slate-600" aria-label="Edit about"><Pencil className="w-4 h-4" /></button>}
        </div>
        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{profileUser.bio || "No bio added yet."}</p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 space-y-4">
          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-slate-900">Experience</h2>
              {isMe && <button type="button" onClick={() => setExpOpen(true)} className="p-2 rounded-full hover:bg-slate-100 text-slate-600" aria-label="Add experience"><Plus className="w-5 h-5" /></button>}
            </div>
            <div className="space-y-5">
              {(profileUser.experience || []).map((exp) => (
                <div key={exp._id || exp.id} className="flex gap-3">
                  <div className="w-10 h-10 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 font-semibold shrink-0">{exp.company?.[0] || "•"}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">{exp.title}</p>
                        <p className="text-sm text-slate-700">{exp.company}{exp.employmentType || exp.employment_type ? ` · ${exp.employmentType || exp.employment_type}` : ""}</p>
                        <p className="text-sm text-slate-500">{[exp.startDate || exp.start_date, exp.endDate || exp.end_date || "Present"].filter(Boolean).join(" - ")}{exp.location ? ` · ${exp.location}` : ""}</p>
                      </div>
                      {isMe && <button type="button" onClick={() => wrapSave(() => deleteExperience(exp._id || exp.id))} className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50" aria-label="Delete experience"><Trash2 className="w-4 h-4" /></button>}
                    </div>
                    {exp.description && <p className="text-sm text-slate-700 mt-2 leading-relaxed">{exp.description}</p>}
                  </div>
                </div>
              ))}
              {(profileUser.experience || []).length === 0 && <p className="text-sm text-slate-500">No experience added yet.</p>}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-slate-900">Education</h2>
              {isMe && <button type="button" onClick={() => setEduOpen(true)} className="p-2 rounded-full hover:bg-slate-100 text-slate-600" aria-label="Add education"><Plus className="w-5 h-5" /></button>}
            </div>
            <div className="space-y-5">
              {(profileUser.education || []).map((edu) => (
                <div key={edu._id || edu.id} className="flex gap-3">
                  <div className="w-10 h-10 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 font-semibold shrink-0">{edu.school?.[0] || "•"}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">{edu.school}</p>
                        <p className="text-sm text-slate-700">{[edu.degree, edu.field].filter(Boolean).join(", ")}</p>
                        <p className="text-sm text-slate-500">{[edu.startYear || edu.start_year, edu.endYear || edu.end_year].filter(Boolean).join(" - ")}</p>
                      </div>
                      {isMe && <button type="button" onClick={() => wrapSave(() => deleteEducation(edu._id || edu.id))} className="p-1.5 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50" aria-label="Delete education"><Trash2 className="w-4 h-4" /></button>}
                    </div>
                    {edu.description && <p className="text-sm text-slate-700 mt-2 leading-relaxed">{edu.description}</p>}
                  </div>
                </div>
              ))}
              {(profileUser.education || []).length === 0 && <p className="text-sm text-slate-500">No education added yet.</p>}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-slate-900">Projects</h2>
              {isMe && <button type="button" onClick={() => setProjectOpen(true)} className="p-2 rounded-full hover:bg-slate-100 text-slate-600" aria-label="Add project"><Plus className="w-5 h-5" /></button>}
            </div>
            <div className="space-y-4">
              {(profileUser.projects || []).map((p) => (
                <div key={p._id || p.id} className="flex gap-3">
                  <div className="w-10 h-10 rounded-md bg-[#eef5fc] flex items-center justify-center text-[#0a66c2] shrink-0"><FolderKanban className="w-5 h-5" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 flex items-center gap-2">{p.title}{p.link ? <a href={p.link} target="_blank" rel="noreferrer" className="text-[#0a66c2]"><ExternalLink className="w-3.5 h-3.5" /></a> : null}</p>
                        {p.description && <p className="text-sm text-slate-700 mt-1 leading-relaxed">{p.description}</p>}
                      </div>
                      {isMe && <button type="button" onClick={() => wrapSave(() => deleteProject(p._id || p.id))} className="p-1.5 rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-600 shrink-0" aria-label="Delete project"><Trash2 className="w-4 h-4" /></button>}
                    </div>
                  </div>
                </div>
              ))}
              {(profileUser.projects || []).length === 0 && <p className="text-sm text-slate-500">No projects added yet.</p>}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-slate-900">Certifications</h2>
              {isMe && <button type="button" onClick={() => setCertOpen(true)} className="p-2 rounded-full hover:bg-slate-100 text-slate-600" aria-label="Add certification"><Plus className="w-5 h-5" /></button>}
            </div>
            <div className="space-y-4">
              {(profileUser.certifications || []).map((cert) => (
                <div key={cert._id || cert.id} className="flex gap-3">
                  <div className="w-10 h-10 rounded-md bg-amber-50 flex items-center justify-center text-amber-600 shrink-0"><Award className="w-5 h-5" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 flex items-center gap-2">
                          {cert.name}
                          {cert.link && <a href={cert.link} target="_blank" rel="noreferrer" className="text-[#0a66c2]" title="View credential"><ExternalLink className="w-3.5 h-3.5" /></a>}
                        </p>
                        <p className="text-sm text-slate-700">{cert.issuer || "Issuer not listed"}</p>
                        <p className="text-xs text-slate-500">
                          {[cert.issuedDate ? `Issued ${cert.issuedDate}` : "", cert.credentialId ? `Credential ${cert.credentialId}` : ""].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      {isMe && <button type="button" onClick={() => wrapSave(() => deleteCertification(cert._id || cert.id))} className="p-1.5 rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-600 shrink-0" aria-label="Delete certification"><Trash2 className="w-4 h-4" /></button>}
                    </div>
                  </div>
                </div>
              ))}
              {(profileUser.certifications || []).length === 0 && <p className="text-sm text-slate-500">No certifications added yet.</p>}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-1">Activity</h2>
            <p className="text-sm text-[#0a66c2] font-medium mb-4">{userPosts.length} posts</p>
            <div className="space-y-4">
              {userPosts.slice(0, 3).map((post) => <PostCard key={post._id} post={post} />)}
              {userPosts.length === 0 && <p className="text-sm text-slate-500">No posts yet.</p>}
            </div>
          </section>
        </div>

        <div className="lg:col-span-4 space-y-4">
          {isOwnProfile && (
            <ProfileStrength
              strength={analytics?.profileStrength}
              isMe={isMe}
              onAction={openStrengthSection}
            />
          )}

          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-slate-900">Skills</h2>
              {isMe && <button type="button" onClick={() => setSkillOpen(true)} className="p-2 rounded-full hover:bg-slate-100 text-slate-600" aria-label="Add skill"><Plus className="w-5 h-5" /></button>}
            </div>
            <ul className="divide-y divide-slate-100">
              {(profileUser.skills || []).map((skill) => (
                <li key={skill.id || skill._id || skill.name} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-900 text-sm">{skill.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{skill.endorsements || skill.endorsedBy?.length || 0} endorsements</p>
                    </div>
                    {isMe ? (
                      <button type="button" onClick={() => wrapSave(() => removeSkill(skill._id || skill.id))} className="text-slate-400 hover:text-rose-600 p-1" aria-label={`Remove ${skill.name}`}><Trash2 className="w-4 h-4" /></button>
                    ) : (
                      <button type="button" onClick={() => wrapSave(() => endorseSkill(profileUser._id, skill._id || skill.id))} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"><Check className="w-3.5 h-3.5" /> Endorse</button>
                    )}
                  </div>
                </li>
              ))}
              {(profileUser.skills || []).length === 0 && <li className="text-sm text-slate-500 py-1">No skills added yet.</li>}
            </ul>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-3">People you may know</h2>
            <div className="space-y-4">
              {users.filter((u) => u._id !== profileUser._id && u._id !== currentUser?._id).slice(0, 3).map((person) => (
                <div key={person._id} className="flex items-start gap-2.5">
                  <Link to={`/profile/${person._id}`}><Avatar user={person} size="sm" /></Link>
                  <div className="min-w-0">
                    <Link to={`/profile/${person._id}`} className="text-sm font-semibold text-slate-900 hover:underline block truncate">{person.name}</Link>
                    <p className="text-xs text-slate-500 line-clamp-2">{person.headline}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <Modal isOpen={editProfileOpen} onClose={() => setEditProfileOpen(false)} title="Edit intro" maxWidth="max-w-xl">
        <form onSubmit={submitProfile} className="p-5 space-y-4">
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          <Field label="Full name"><input value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="input" required /></Field>
          <Field label="Headline"><input value={profileForm.headline} onChange={(e) => setProfileForm({ ...profileForm, headline: e.target.value })} className="input" /></Field>
          <Field label="Location"><input value={profileForm.location} onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })} className="input" /></Field>
          <Field label="About"><textarea value={profileForm.bio} onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })} className="input min-h-[120px]" /></Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Profile picture"><input type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)} className="block w-full text-xs text-slate-500 file:mr-2 file:px-3 file:py-2 file:rounded-md file:border-0 file:bg-[#eef5fc] file:text-[#0a66c2] file:font-semibold" /></Field>
            <Field label="Cover picture"><input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} className="block w-full text-xs text-slate-500 file:mr-2 file:px-3 file:py-2 file:rounded-md file:border-0 file:bg-[#eef5fc] file:text-[#0a66c2] file:font-semibold" /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditProfileOpen(false)} className="px-4 py-2 rounded-full text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#0a66c2] hover:bg-[#004182] disabled:opacity-60">{saving ? "Saving..." : "Save"}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={expOpen} onClose={() => setExpOpen(false)} title="Add experience" maxWidth="max-w-xl">
        <form onSubmit={submitExp} className="p-5 space-y-4">
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          <Field label="Title *"><input value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} className="input" required /></Field>
          <Field label="Company *"><input value={expForm.company} onChange={(e) => setExpForm({ ...expForm, company: e.target.value })} className="input" required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start date"><input value={expForm.startDate} onChange={(e) => setExpForm({ ...expForm, startDate: e.target.value })} className="input" placeholder="e.g. Jan 2023" /></Field>
            <Field label="End date"><input value={expForm.endDate} onChange={(e) => setExpForm({ ...expForm, endDate: e.target.value })} className="input" placeholder="Present" /></Field>
          </div>
          <Field label="Location"><input value={expForm.location} onChange={(e) => setExpForm({ ...expForm, location: e.target.value })} className="input" /></Field>
          <Field label="Description"><textarea value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className="input min-h-[100px]" /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setExpOpen(false)} className="px-4 py-2 rounded-full text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#0a66c2] hover:bg-[#004182] disabled:opacity-60">{saving ? "Saving..." : "Save"}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={eduOpen} onClose={() => setEduOpen(false)} title="Add education" maxWidth="max-w-xl">
        <form onSubmit={submitEdu} className="p-5 space-y-4">
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          <Field label="School *"><input value={eduForm.school} onChange={(e) => setEduForm({ ...eduForm, school: e.target.value })} className="input" required /></Field>
          <Field label="Degree"><input value={eduForm.degree} onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })} className="input" /></Field>
          <Field label="Field of study"><input value={eduForm.field} onChange={(e) => setEduForm({ ...eduForm, field: e.target.value })} className="input" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start year"><input value={eduForm.startYear} onChange={(e) => setEduForm({ ...eduForm, startYear: e.target.value })} className="input" /></Field>
            <Field label="End year"><input value={eduForm.endYear} onChange={(e) => setEduForm({ ...eduForm, endYear: e.target.value })} className="input" /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEduOpen(false)} className="px-4 py-2 rounded-full text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#0a66c2] hover:bg-[#004182] disabled:opacity-60">{saving ? "Saving..." : "Save"}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={skillOpen} onClose={() => setSkillOpen(false)} title="Add skill" maxWidth="max-w-md">
        <form onSubmit={submitSkill} className="p-5 space-y-4">
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          <Field label="Skill name *"><input value={skillName} onChange={(e) => setSkillName(e.target.value)} className="input" placeholder="e.g. React.js" required /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSkillOpen(false)} className="px-4 py-2 rounded-full text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#0a66c2] hover:bg-[#004182] disabled:opacity-60">{saving ? "Saving..." : "Add"}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={projectOpen} onClose={() => setProjectOpen(false)} title="Add project" maxWidth="max-w-xl">
        <form onSubmit={submitProject} className="p-5 space-y-4">
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          <Field label="Project title *"><input value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} className="input" required /></Field>
          <Field label="Description"><textarea value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} className="input min-h-[100px]" /></Field>
          <Field label="Project link"><input value={projectForm.link} onChange={(e) => setProjectForm({ ...projectForm, link: e.target.value })} className="input" placeholder="https://..." /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setProjectOpen(false)} className="px-4 py-2 rounded-full text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#0a66c2] hover:bg-[#004182] disabled:opacity-60">{saving ? "Saving..." : "Save"}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={certOpen} onClose={() => setCertOpen(false)} title="Add certification" maxWidth="max-w-xl">
        <form onSubmit={submitCertification} className="p-5 space-y-4">
          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
          <Field label="Certification name *"><input value={certForm.name} onChange={(e) => setCertForm({ ...certForm, name: e.target.value })} className="input" placeholder="e.g. AWS Certified Developer" required /></Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Issuer"><input value={certForm.issuer} onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })} className="input" /></Field>
            <Field label="Issued"><input value={certForm.issuedDate} onChange={(e) => setCertForm({ ...certForm, issuedDate: e.target.value })} className="input" placeholder="e.g. 2024" /></Field>
            <Field label="Credential ID"><input value={certForm.credentialId} onChange={(e) => setCertForm({ ...certForm, credentialId: e.target.value })} className="input" /></Field>
            <Field label="Credential link"><input value={certForm.link} onChange={(e) => setCertForm({ ...certForm, link: e.target.value })} className="input" placeholder="https://..." /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCertOpen(false)} className="px-4 py-2 rounded-full text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#0a66c2] hover:bg-[#004182] disabled:opacity-60">{saving ? "Saving..." : "Add certification"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-700 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
