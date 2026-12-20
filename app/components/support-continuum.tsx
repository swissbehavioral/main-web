import { HeartbeatIcon, IntersectIcon, UsersThreeIcon } from "@phosphor-icons/react/ssr";
import { support } from "../data/care";
import { T } from "./locale";
import { usePageData } from "./page-copy";
const stageIcons = [HeartbeatIcon, IntersectIcon, UsersThreeIcon];
export function SupportContinuum() {
  const content = usePageData(support);
  return (
    <figure className="continuity">
      <header>
        <p className="read-label">
          <T>Clinical care &amp; community support</T>
        </p>
        <h2>
          <T>The care continuum</T>
        </h2>
      </header>
      <ol role="list">
        {content.stages.map((stage, i) => {
          const Icon = stageIcons[i];
          return (
            <li key={i} className={"continuum-stage-" + i}>
              <Icon size={37} weight="duotone" aria-hidden />
              <div>
                <span>
                  <T>{stage.owner}</T>
                </span>
                <h3>
                  <T>{stage.title}</T>
                </h3>
                <p>
                  <T>{stage.body}</T>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      <figcaption>
        <T>{content.overlap}</T>
      </figcaption>
    </figure>
  );
}
