// Decorative brand panel displayed on the left side of the desktop auth split layout.

import { BarChart3, BellRing, Compass, FolderKanban } from 'lucide-react';

const AUTH_FEATURES = [
  {
    icon: FolderKanban,
    text: 'Organize every application from wishlist to offer',
  },
  {
    icon: BellRing,
    text: 'Stay ahead with upcoming follow-up reminders',
  },
  {
    icon: BarChart3,
    text: 'Track pipeline progress with clear status insights',
  },
];

// Renders the HireTrail identity, value proposition, and feature highlights on desktop viewports.
function AuthBrandPanel() {
  return (
    <aside className="auth-brand-panel" aria-label="About HireTrail">
      <div className="auth-brand-content">
        <div className="auth-brand-logo">
          <span className="auth-brand-icon" aria-hidden="true">
            <Compass size={22} strokeWidth={2.25} />
          </span>
          <span className="auth-brand-name">HireTrail</span>
        </div>

        <h2 className="auth-brand-tagline">
          Never lose track of an application again
        </h2>

        <ul className="auth-feature-list">
          {AUTH_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <li key={feature.text} className="auth-feature-item">
                <span className="auth-feature-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <span>{feature.text}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}

export default AuthBrandPanel;
