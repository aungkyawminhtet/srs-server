require("dotenv").config();
import { DbConnect } from "./dbConnect";
import Program from "../models/program";
import Subject from "../models/subject";
import Tutor from "../models/tutor";
import Schedule from "../models/schedule";
import User from "../models/user";
const { encode } = require("./helper");

export const seedDatabase = async () => {
  try {
    await DbConnect();
    console.log("Seeding database initial records...");

    // 1. Seed Tutors
    const tutorsCount = await Tutor.countDocuments();
    if (tutorsCount === 0) {
      await Tutor.insertMany([
        {
          name: "Lin Chen",
          email: "lin.chen@tutoreem.edu",
          subject: "Mathematics & Computer Science",
          role: "Senior Academic Mentor & Advisor",
          bio: "Specializing in Algebra, Discrete Math, and Computing with 7+ years of 1-on-1 pedagogical mastery.",
          avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
          rating: 4.95,
          experienceYears: 7,
          activeStudents: 14,
          availability: ["Mon, Wed, Fri 4-7 PM ET", "Sat 10 AM-2 PM ET"],
          isActive: true,
        },
        {
          name: "Dr. Maya Patel",
          email: "maya.patel@tutoreem.edu",
          subject: "Middle & High School Biology",
          role: "Lead Science Mentor",
          bio: "Ph.D. in Cellular Biology; empowers learners to explore through hands-on experimental reasoning.",
          avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
          rating: 4.9,
          experienceYears: 6,
          activeStudents: 11,
          availability: ["Tue, Thu 3:30-6 PM ET"],
          isActive: true,
        },
        {
          name: "Sarah Jenkins",
          email: "sarah.j@tutoreem.edu",
          subject: "Data Structures & High School Math",
          role: "STEM Specialist",
          bio: "Ex-software engineer passionate about unlocking algorithmic intuition and stress-free math thinking.",
          avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80",
          rating: 4.88,
          experienceYears: 5,
          activeStudents: 9,
          availability: ["Mon, Tue, Thu 5-8 PM ET"],
          isActive: true,
        },
      ]);
      console.log("✓ Tutors seeded");
    }

    // 2. Seed Subjects
    const subjectsCount = await Subject.countDocuments();
    if (subjectsCount === 0) {
      await Subject.insertMany([
        {
          name: "Mathematics",
          code: "MATH",
          description: "From foundational arithmetic to advanced calculus & linear equations.",
          category: "STEM",
          icon: "Calculator",
          color: "#0A5C4C",
          programsCount: 5,
        },
        {
          name: "Biology & Life Science",
          code: "BIO",
          description: "Cellular biology, ecology, human anatomy and scientific enquiry.",
          category: "STEM",
          icon: "Dna",
          color: "#0E6E5B",
          programsCount: 3,
        },
        {
          name: "Computer Science",
          code: "CS",
          description: "Algorithms, database systems, Python, and programming foundations.",
          category: "Technology",
          icon: "Code",
          color: "#1F4E5B",
          programsCount: 4,
        },
      ]);
      console.log("✓ Subjects seeded");
    }

    // 3. Seed Programs
    const programsCount = await Program.countDocuments();
    if (programsCount === 0) {
      await Program.insertMany([
        {
          title: "Algebra I, minus the overwhelm",
          slug: "algebra-minus-overwhelm",
          subject: "Mathematics",
          category: "Middle to High School",
          description: "Step-by-step Mastery of linear equations, inequalities, graphs, and polynomials with patient 1-on-1 mentoring.",
          tutorName: "Lin Chen",
          tutorRole: "Senior Academic Mentor & Advisor",
          tutorAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
          lessonsCount: 8,
          price: 150000,
          priceCurrency: "MMK",
          level: "Grades 8–10",
          features: [
            "Weekly live 1-on-1 collaborative whiteboard lessons",
            "Direct mentor chat for homework unblocking",
            "Personalized diagnostic to spot learning gaps",
            "Bi-weekly parent progress transparency reports",
          ],
          syllabus: [
            { title: "Module 1", desc: "Linear equations & inverse operations" },
            { title: "Module 2", desc: "Multi-step balancing & checking steps" },
            { title: "Module 3", desc: "Graphing slopes, intercepts & systems" },
            { title: "Module 4", desc: "Real-world word problem modeling" },
          ],
          progress: 62,
          isActive: true,
        },
        {
          title: "Science, explored",
          slug: "science-explored",
          subject: "Biology & Life Science",
          category: "Middle School Biology",
          description: "Hands-on biological reasoning, microscopic exploration, and scientific hypothesis formulation.",
          tutorName: "Dr. Maya Patel",
          tutorRole: "Lead Science Mentor",
          tutorAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
          lessonsCount: 8,
          price: 140000,
          priceCurrency: "MMK",
          level: "Grades 6–9",
          features: [
            "Interactive lab reflections & microscopy slides",
            "Guided experimental scientific method logs",
            "Clear explanations of cell mechanics & genetics",
          ],
          syllabus: [
            { title: "Module 1", desc: "Scientific Method & Observation" },
            { title: "Module 2", desc: "Cell Structure, Osmosis & Diffusion" },
            { title: "Module 3", desc: "Ecosystems and Energy Transfer" },
          ],
          progress: 38,
          isActive: true,
        },
        {
          title: "1501208 Database Systems",
          slug: "database-systems",
          subject: "Computer Science",
          category: "Undergraduate / Advanced",
          description: "Relational database models, SQL optimization, ACID transactions, and database normalization.",
          tutorName: "Lin Chen",
          tutorRole: "Lead Computing Advisor",
          tutorAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
          lessonsCount: 12,
          price: 180000,
          priceCurrency: "MMK",
          level: "Advanced High School & College Prep",
          features: [
            "Hands-on SQL Lab sessions",
            "Schema ERD design and normalization drills",
            "Weekly 1-on-1 code reviews and project grading",
          ],
          progress: 75,
          isActive: true,
        },
      ]);
      console.log("✓ Programs seeded");
    }

    // 4. Seed default Admin (admin@gmail.com / admin123) and Student accounts
    const adminEmail = "admin@gmail.com";
    const adminUser = await User.findOne({ email: adminEmail });
    if (!adminUser) {
      await new User({
        name: "Administrator",
        email: adminEmail,
        password: encode("admin123"),
        role: "admin",
        phone: "+95 9 123456789",
      }).save();
      console.log(`✓ Default Admin created (${adminEmail} / admin123)`);
    } else {
      // Ensure password and role are in sync
      adminUser.role = "admin";
      adminUser.password = encode("admin123");
      await adminUser.save();
      console.log(`✓ Default Admin verified (${adminEmail} / admin123)`);
    }

    // Also support admin@tutoreem.edu if needed
    const tutoreemAdmin = await User.findOne({ email: "admin@tutoreem.edu" });
    if (!tutoreemAdmin) {
      await new User({
        name: "Platform Administrator",
        email: "admin@tutoreem.edu",
        password: encode("admin123"),
        role: "admin",
        phone: "+95 9 123456789",
      }).save();
    }

    const studentExists = await User.findOne({ email: "emma.thant@student.edu" });
    if (!studentExists) {
      await new User({
        name: "Emma Thant",
        email: "emma.thant@student.edu",
        password: encode("student123"),
        role: "student",
        studentId: "STU-2026-0001",
        grade: "Grade 8",
        phone: "+95 9 987654321",
      }).save();
      console.log("✓ Default Student created (emma.thant@student.edu / student123)");
    }

    console.log("All database seeds completed successfully!");
  } catch (err) {
    console.error("Error seeding database:", err);
  }
};

if (require.main === module) {
  seedDatabase().then(() => process.exit(0));
}
