import { z } from "zod";

export const confessionSchema = z.object({
  title: z.string().trim().max(100, "Keep the title under 100 characters.").optional().or(z.literal("")),
  content: z.string().trim().min(1, "Write a little more before you send it.").max(10000, "Keep your story under 10,000 characters."),
  categoryId: z.string().cuid("Choose one of the available categories."),
  nickname: z.string().trim().max(30, "Keep the nickname under 30 characters.").optional().or(z.literal("")),
  guidelineAgreement: z.literal("on", { error: "Please agree to the community guidelines." }),
  ipCollectionAgreement: z.literal("on", { error: "Please acknowledge the IP address collection notice." }),
  shareLocation: z.literal("on").optional(),
  locationLatitude: z.string().optional(),
  locationLongitude: z.string().optional(),
  locationAccuracyMeters: z.string().optional(),
  website: z.string().max(0).optional(),
  turnstileToken: z.string().optional(),
});
