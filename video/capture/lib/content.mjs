// What the video shows, fixed by docs/superpowers/specs/2026-11-26-demo-video-design.md.

export const CODING_QUESTION = {
  text: "Valid Parentheses: given a string made of ()[]{}, return true if every bracket is closed by the same type, in the right order.",
  category: "technical",
  difficulty: "easy",
};

export const DESIGN_QUESTION = {
  text: "Design a photo-sharing service on AWS for 10 million users: uploads, a personalized feed, low latency worldwide. Walk me through your architecture, caching and database choices.",
  category: "system-design",
  difficulty: "hard",
};

// The candidate's answer to the coding question (JavaScript, the editor's default).
export const SOLUTION = `function isValid(s) {
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  for (const c of s) {
    if (c in pairs) {
      if (stack.pop() !== pairs[c]) return false;
    } else {
      stack.push(c);
    }
  }
  return stack.length === 0;
}

console.log(isValid("()[]{}"));
console.log(isValid("(]"));
console.log(isValid("{[()]}"));`;

// The architecture drawn on the whiteboard, in the board's screen coordinates (px from the
// whiteboard's top-left corner, at 100% zoom).
const box = (id, label, x, y, w = 170, h = 70) => ({ id, label, x, y, w, h });
export const DIAGRAM = {
  boxes: [
    box("users", "Users", 20, 200, 110),
    box("cdn", "CloudFront (CDN)", 175, 200, 165),
    box("alb", "ALB", 390, 200, 100),
    box("api", "API service (ECS)", 545, 200, 165),
    box("redis", "ElastiCache (Redis)", 880, 50, 180),
    box("rds", "RDS PostgreSQL", 880, 200, 180),
    box("s3", "S3 (photos)", 880, 350, 180),
    box("sqs", "SQS", 570, 480, 110),
    box("worker", "Thumbnail worker", 880, 480, 180),
  ],
  arrows: [
    { from: "users", to: "cdn" },
    { from: "cdn", to: "alb" },
    { from: "alb", to: "api" },
    { from: "api", to: "redis", label: "feed cache" },
    { from: "api", to: "rds", label: "users, posts" },
    { from: "api", to: "s3", label: "upload" },
    { from: "api", to: "sqs" },
    { from: "sqs", to: "worker" },
    { from: "worker", to: "s3" },
  ],
};

// What the candidate "says" to the avatar (typed in "Type instead").
export const LINES = {
  code: "I'm done. I used a stack and checked that nothing is left open at the end.",
  design:
    "My design is on the whiteboard: CloudFront in front, Redis for the feed, Postgres for users and posts, S3 and SQS for photo processing.",
};

export const CANDIDATE = { name: "Maya Cohen", email: "maya.cohen@example.com", company: "Acme Corp" };
