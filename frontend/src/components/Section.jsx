export function Section({ title, count, description, Icon, children, tone = 'default', collapsed = false, onToggle }) {
  return (
    <section className={`section ${tone}`}>
      <button className="sectionHeader" type="button" onClick={onToggle} disabled={!onToggle}>
        <span className="sectionTitleBlock">
          {Icon && (
            <span className="sectionIcon" aria-hidden="true">
              <Icon size={16} />
            </span>
          )}
          <span className="sectionCopy">
            <span className="sectionTitleLine">
              <h2>{title}</h2>
              <span className="sectionCount">{count}</span>
            </span>
            {description && <span className="sectionDescription">{description}</span>}
          </span>
        </span>
      </button>
      {!collapsed && children}
    </section>
  );
}
