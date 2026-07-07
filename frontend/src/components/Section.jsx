export function Section({ title, count, children, tone = 'default', collapsed = false, onToggle }) {
  return (
    <section className={`section ${tone}`}>
      <button className="sectionHeader" type="button" onClick={onToggle} disabled={!onToggle}>
        <h2>{title}</h2>
        <span>{count}</span>
      </button>
      {!collapsed && children}
    </section>
  );
}
