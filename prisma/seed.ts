import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const categories = [
  ["Love & Crush", "love-crush", "❤️", "#F472B6", "For the butterflies, almosts, and quiet admirations."],
  ["Relationship", "relationship", "💕", "#F472B6", "The complicated, beautiful parts of being together."],
  ["Friendship", "friendship", "🫂", "#67E8F9", "People who make college feel like home."],
  ["College Life", "college-life", "🎓", "#A78BFA", "All the little moments that make this place ours."],
  ["Funny & Memes", "funny-memes", "😂", "#FBBF24", "A little chaos, shared for the plot."],
  ["Secrets", "secrets", "🤫", "#8B5CF6", "Things you have been holding onto."],
  ["Academic Life", "academic-life", "📚", "#67E8F9", "Deadlines, discoveries, and everything between."],
  ["Teachers & Professors", "teachers-professors", "👨‍🏫", "#A78BFA", "Stories about the people who teach us."],
  ["Rants & Frustrations", "rants-frustrations", "😤", "#FB7185", "Let it out. We have all been there."],
  ["Anonymous Advice", "anonymous-advice", "💭", "#67E8F9", "Ask the college. Someone might know."],
  ["Appreciation", "appreciation", "💜", "#A78BFA", "A thank you that deserves to be heard."],
  ["Confessions & Regrets", "confessions-regrets", "🥀", "#FB7185", "The things we wish we could say out loud."],
  ["College Events", "college-events", "🎉", "#FBBF24", "The stories made together."],
  ["Other", "other", "🌐", "#94A3B8", "Every story belongs somewhere."],
] as const;

async function main() {
  for (const [sortOrder, [name, slug, icon, color, description]] of categories.entries()) {
    await prisma.category.upsert({ where: { slug }, update: {}, create: { name, slug, icon, color, description, sortOrder } });
  }
  await prisma.siteSetting.upsert({ where: { key: "commentsEnabled" }, update: {}, create: { key: "commentsEnabled", value: "false" } });
  await prisma.siteSetting.upsert({ where: { key: "submissionsEnabled" }, update: {}, create: { key: "submissionsEnabled", value: "true" } });
  console.log("Seeded 14 categories and default settings.");
}

main().finally(() => prisma.$disconnect());
