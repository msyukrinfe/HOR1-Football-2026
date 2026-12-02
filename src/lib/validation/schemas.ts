import { z } from 'zod';
import { EXCLUDED_TEAM_CODE, GROUP_A_CODES } from '../competition/constants';

export const loginFormSchema = z.object({
  username: z.string().trim().min(1, 'กรุณากรอกชื่อผู้ใช้'),
  password: z.string().min(6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'),
});

export const groupADrawSchema = z
  .object({
    positionA: z.number().int(),
    positionB: z.number().int(),
    positionC: z.number().int(),
    positionD: z.number().int(),
    positionE: z.number().int(),
  })
  .superRefine((val, ctx) => {
    const arr = [val.positionA, val.positionB, val.positionC, val.positionD, val.positionE];
    if (arr.includes(EXCLUDED_TEAM_CODE)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'ทีมรหัส 38 ไม่ได้เข้าร่วมการแข่งขันในปี 2569',
      });
    }
    const allowed = new Set<number>(GROUP_A_CODES);
    if (arr.some((c) => !allowed.has(c))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'เลือกได้เฉพาะทีมในสาย A (37, 39, 40, 41, 42)',
      });
    }
    if (new Set(arr).size !== 5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'ห้ามเลือกทีมซ้ำกันในตำแหน่ง A-E',
      });
    }
  });

export const matchScoreUpdateSchema = z.object({
  homeNormalGoals: z.number().int().min(0).max(99),
  awayNormalGoals: z.number().int().min(0).max(99),
  penaltyOutcome: z.enum(['NOT_APPLICABLE', 'PENDING', 'SCORED', 'MISSED', 'WAIVED']),
});
