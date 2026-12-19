import { Sparkles, CircleCheck, Circle, Award, ArrowRight } from "lucide-react";

const ACTIONS = {
  about: "Add an About section",
  experience: "Add experience",
  education: "Add education",
  skills: "Add skills",
  certifications: "Add certification",
};

function strengthLabel(percent) {
  if (percent >= 90) return "All-star profile";
  if (percent >= 65) return "Strong profile";
  if (percent >= 40) return "Getting there";
  return "Needs a boost";
}

export default function ProfileStrength({ strength, onAction, isMe = true }) {
  if (!strength) return null;
  const percent = Math.max(0, Math.min(100, strength.percent || 0));
  const skills = strength.mostEndorsedSkills || [];

  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-5 h-5 text-[#0a66c2]" />
        <h2 className="text-base font-semibold text-slate-900">Profile strength</h2>
      </div>

      <div className="flex items-center gap-4 mb-5">
        <div className="relative w-20 h-20 shrink-0">
          <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90" aria-hidden="true">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" strokeWidth="3.2" />
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#0a66c2" strokeWidth="3.2" strokeLinecap="round" strokeDasharray={`${percent} 100`} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-slate-900">{percent}%</span>
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">{strengthLabel(percent)}</p>
          <p className="text-xs text-slate-500 mt-1">Calculated from your profile details.</p>
          {isMe && strength.missing?.length > 0 && (
            <p className="text-xs text-[#0a66c2] font-medium mt-2">{strength.missing.length} section{strength.missing.length > 1 ? "s" : ""} to complete</p>
          )}
        </div>
      </div>

      <ul className="space-y-2 mb-5">
        {(strength.checks || []).map((check) => (
          <li key={check.key}>
            {isMe && !check.done ? (
              <button type="button" title={ACTIONS[check.key]} onClick={() => onAction?.(check.key)} className="w-full flex items-center gap-2.5 text-left px-2.5 py-2 rounded-lg border border-dashed border-slate-300 hover:border-[#0a66c2] hover:bg-[#f5f9ff] transition-colors">
                <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-sm text-slate-700 flex-1">{check.label}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#0a66c2]" />
              </button>
            ) : (
              <div className="flex items-center gap-2.5 px-2.5 py-2">
                <CircleCheck className={`w-4 h-4 shrink-0 ${check.done ? "text-emerald-600" : "text-slate-300"}`} />
                <span className={`text-sm ${check.done ? "text-slate-700" : "text-slate-500"}`}>{check.label}</span>
                {!isMe && !check.done && <span className="ml-auto text-xs text-slate-400">Not added</span>}
              </div>
            )}
          </li>
        ))}
      </ul>

      {isMe && strength.missing?.length > 0 && (
        <div className="rounded-lg bg-[#eef5fc] border border-[#bfdbfe] px-3 py-2.5 mb-5">
          <p className="text-xs font-semibold text-[#0a66c2] mb-1">Suggested next step</p>
          <p className="text-xs text-slate-700">{strength.missing[0].hint}</p>
        </div>
      )}

      <div className="pt-4 border-t border-slate-100">
        <div className="flex items-center gap-2 mb-3">
          <Award className="w-4 h-4 text-amber-600" />
          <h3 className="text-sm font-semibold text-slate-900">Most endorsed skills</h3>
        </div>
        {skills.length > 0 ? (
          <ul className="space-y-2">
            {skills.map((skill) => (
              <li key={skill.id || skill.name} className="flex items-center gap-2">
                <span className="text-sm text-slate-700 truncate flex-1">{skill.name}</span>
                <span className="text-xs font-semibold text-[#0a66c2] bg-[#eef5fc] rounded-full px-2 py-0.5">{skill.endorsements || 0}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500">Add skills and collect endorsements to see your top skills here.</p>
        )}
      </div>
    </section>
  );
}
