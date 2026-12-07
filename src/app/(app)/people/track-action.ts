"use server";
import { generateTrackToken } from "@/lib/locations";
export async function createTrackLink(personId: string) { return generateTrackToken(personId); }
