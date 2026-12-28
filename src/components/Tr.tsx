import { cn } from "../utils/cn";

type TrProps = {
  de: string;
  en: string;
  /** The surrounding link (class "tr-host") triggers the translation. */
  hosted?: boolean;
  /** Inside running text: show English in a small popover so the line does not reflow. */
  inline?: boolean;
  className?: string;
};

/** German original that turns into English on hover or keyboard focus. */
export function Tr({ de, en, hosted = false, inline = false, className }: TrProps) {
  return (
    <span className={cn("tr", inline && "tr-inline", className)} tabIndex={hosted ? undefined : 0}>
      <span className="tr-de" lang="de">
        {de}
      </span>
      <span className="tr-en" lang="en">
        {en}
      </span>
    </span>
  );
}
