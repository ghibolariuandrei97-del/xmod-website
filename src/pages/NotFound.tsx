import { Link } from "../router";
import { I } from "../components/Icons";
import { PageHead } from "../components/Layout";

export default function NotFound() {
  return (
    <PageHead eyebrow="404" title={<>This page <span className="grad">doesn't exist.</span></>}>
      <p className="lead">The link may be old, or the address mistyped.</p>
      <div className="btns" style={{ marginTop: 28, marginBottom: 80 }}>
        <Link to="/" className="btn primary"><I.arrow width={18} style={{ transform: "scaleX(-1)" }} /> Home</Link>
        <Link to="/docs" className="btn">Documentation</Link>
      </div>
    </PageHead>
  );
}
