/** All built-in 3D activities, by course. */
import { ENGLISH1_ACTIVITIES } from "./english1";
import { MATHS2_ACTIVITIES } from "./maths2";
import { MATHS3_ACTIVITIES } from "./maths3";
import { MATHS4_ACTIVITIES } from "./maths4";
import { MATHS5_ACTIVITIES } from "./maths5";
import { MATHS6_ACTIVITIES } from "./maths6";
import { PDL5_ACTIVITIES } from "./pdl5";
import { WORK3_ACTIVITIES } from "./work3";
import { WORK4_ACTIVITIES } from "./work4";
import type { Activity3D } from "./types";

export const ACTIVITIES_3D: Activity3D[] = [...ENGLISH1_ACTIVITIES, ...MATHS2_ACTIVITIES, ...MATHS3_ACTIVITIES, ...WORK3_ACTIVITIES, ...MATHS4_ACTIVITIES, ...WORK4_ACTIVITIES, ...MATHS5_ACTIVITIES, ...PDL5_ACTIVITIES, ...MATHS6_ACTIVITIES];

export function getActivity3D(key: string | null | undefined): Activity3D | null {
  return ACTIVITIES_3D.find((a) => a.key === key) ?? null;
}
