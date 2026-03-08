"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

// Must stay in sync with FilterSideBar.tsx FILTER_VERSION constant
const FILTER_VERSION = "v4-class8-english";
const FILTERS_KEY    = "openschools_saved_filters";
const VERSION_KEY    = "openschools_filter_version";

interface Props {
  label:         string;
  syllabusId:    number;
  syllabusTitle: string;
  unitId:        number | null;
  chapterId:     number | null;
  markId?:       number | null;
  className:     string;
  children:      ReactNode;
}

export default function PracticeLink({
  label, syllabusId, syllabusTitle, unitId, chapterId, markId = null, className, children,
}: Props) {
  const router = useRouter();

  const handleClick = () => {
    try {
      localStorage.setItem(FILTERS_KEY, JSON.stringify({
        syllabusId,
        syllabusTitle,
        unitId,
        chapterId,
        subtopicId:   null,
        markId:       markId ?? null,
        typeId:       null,
        difficultyId: null,
        examTrack:    null,
      }));
      // Write matching version so FilterSidebar's version check doesn't wipe our filters
      localStorage.setItem(VERSION_KEY, FILTER_VERSION);
    } catch { /* ignore storage errors (e.g. private browsing) */ }
    router.push("/practice");
  };

  return (
    <button onClick={handleClick} className={className} aria-label={label}>
      {children}
    </button>
  );
}
