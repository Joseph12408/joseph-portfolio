/** The big section header: masked title slide-up, mono number, intro line and a drawn rule. */
export default function SectionHead({
  id,
  title,
  num,
  intro,
}: {
  id: string;
  title: string;
  num: string;
  intro: string;
}) {
  return (
    <div className="sh">
      <div className="sh-row">
        <h2 id={id} className="shh">
          <span className="shm">
            <span className="sht">{title}</span>
          </span>
          <span className="shn" aria-hidden="true">
            ({num})
          </span>
        </h2>
        <p className="shi">{intro}</p>
      </div>
      <div className="shl" />
    </div>
  );
}
