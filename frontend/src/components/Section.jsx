export function Section({ title, count, children, tone = 'default' }) {
  return (
    <section className={`section ${tone}`}>
      <div className="sectionHeader">
        <h2>{title}</h2>
        <span>{count}</span>
      </div>
      {children}
    </section>
  );
}

