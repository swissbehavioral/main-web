import { HeartbeatIcon, IntersectIcon, UsersThreeIcon } from "@phosphor-icons/react/ssr";
import { support } from "../data/care";
import { T } from "./locale";
import { usePageData } from "./page-copy";

const stageIcons = [HeartbeatIcon, IntersectIcon, UsersThreeIcon];
const contourOffsets = [-52, -39, -26, -13, 0, 13, 26, 39, 52];

function ContinuumArtwork() {
  return (
    <div className="continuum-artwork" aria-hidden="true">
      <svg viewBox="0 0 1200 260" preserveAspectRatio="none" focusable="false">
        <g className="continuum-stage-0 continuum-field">
          <path d="M-100 130 C65 10 175 -25 306 49 C404 103 457 139 582 132 C458 179 412 204 306 220 C160 248 48 213 -100 130Z" />
          <path d="M-100 148 C76 61 182 15 309 72 C413 118 449 153 540 148 C426 189 377 202 292 206 C136 216 49 190 -100 148Z" />
        </g>
        <g className="continuum-stage-2 continuum-field">
          <path d="M1300 130 C1135 10 1025 -25 894 49 C796 103 743 139 618 132 C742 179 788 204 894 220 C1040 248 1152 213 1300 130Z" />
          <path d="M1300 148 C1124 61 1018 15 891 72 C787 118 751 153 660 148 C774 189 823 202 908 206 C1064 216 1151 190 1300 148Z" />
        </g>
        <g className="continuum-stage-1 continuum-field">
          <path d="M214 133 C383 165 424 20 600 30 C776 20 817 165 986 133 C816 160 757 231 600 229 C443 231 384 160 214 133Z" />
          <path d="M291 138 C429 144 464 52 600 57 C736 52 771 144 909 138 C776 164 732 205 600 202 C468 205 424 164 291 138Z" />
        </g>
        <g className="continuum-contours">
          {contourOffsets.map((offset) => (
            <path
              key={offset}
              transform={`translate(0 ${offset})`}
              d="M-40 155 C130 28 217 57 344 120 S504 173 600 126 S774 65 880 115 S1060 183 1240 103"
            />
          ))}
        </g>
        <path className="continuum-connector" d="M0 130H1200" />
        <g className="continuum-junction">
          <circle cx="400" cy="130" r="10" />
          <circle cx="800" cy="130" r="10" />
        </g>
      </svg>
      <div className="continuum-seals">
        {stageIcons.map((Icon, index) => (
          <span key={index} className={`continuum-seal continuum-stage-${index}`}>
            <Icon size={34} weight="duotone" />
          </span>
        ))}
      </div>
    </div>
  );
}

export function SupportContinuum() {
  const content = usePageData(support);

  return (
    <figure className="support-continuum">
      <header className="continuum-heading">
        <p><T>Clinical care &amp; community support</T></p>
        <h2><T>The care continuum</T></h2>
      </header>
      <ContinuumArtwork />
      <ul className="continuum-stages" role="list">
        {content.stages.map((stage, index) => {
          const Icon = stageIcons[index];

          return (
            <li key={stage.title} className={`continuum-stage continuum-stage-${index}`}>
              <div className="continuum-stage-label">
                <Icon size={20} weight="duotone" aria-hidden="true" />
                <span><T>{stage.owner}</T></span>
              </div>
              <h3><T>{stage.title}</T></h3>
              <p><T>{stage.body}</T></p>
            </li>
          );
        })}
      </ul>
      <figcaption className="continuum-overlap">
        <IntersectIcon size={24} weight="duotone" aria-hidden="true" />
        <p><T>{content.overlap}</T></p>
      </figcaption>
    </figure>
  );
}
