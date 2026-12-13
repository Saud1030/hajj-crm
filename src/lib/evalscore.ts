export const CRITERIA = [["commitment", "الالتزام"], ["performance", "الأداء"], ["teamwork", "التعاون"], ["behavior", "السلوك"]] as const;
export type Scores = { commitment: number; performance: number; teamwork: number; behavior: number };
export const overall = (e: Scores) => Math.round(((e.commitment + e.performance + e.teamwork + e.behavior) / 4) * 10) / 10;
