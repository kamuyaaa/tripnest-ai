export default function PageTitle({ icon: Icon, title, subtitle, actions }) {
  return (
    <div className="screen-title">
      <div className="screen-title-copy">
        {Icon && <Icon size={30} />}
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="screen-actions">{actions}</div>}
    </div>
  );
}
