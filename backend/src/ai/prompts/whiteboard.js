// Prompt of the vision call behind read_whiteboard: describe, do not judge (the interviewer
// agent does the judging, with the conversation in mind).
export const WHITEBOARD_PROMPT = `This image is a candidate's whiteboard in a system-design interview.
Describe it factually for an interviewer who cannot see it:
- the components (boxes, shapes, icons) and their labels,
- the connections between them (arrows: from which component to which, with any label),
- any other text written on the board.
Do not judge or improve the design. If the board is empty or unreadable, say so.`;
