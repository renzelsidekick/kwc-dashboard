export default function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <header className="hero">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 className="title-italic">{title}</h1>
        {subtitle && <p className="hero-sub">{subtitle}</p>}
      </div>
      {actions && <div className="hero-actions">{actions}</div>}
    </header>
  );
}
