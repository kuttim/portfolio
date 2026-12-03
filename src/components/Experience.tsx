import { experience } from "../data";

export function Experience() {
  return (
    <section className="section" id="experience">
      <p className="cmd"><span>$</span> git log --oneline</p>
      <ol className="log">
        {experience.map((job, i) => (
          <li key={job.dir} className={i === 0 ? "is-latest" : ""}>
            <span className="log__when">{job.period}</span>
            <h2>{job.dir} <small>{job.role}</small></h2>
            <ul>
              {job.notes.map((n) => <li key={n}>{n}</li>)}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
