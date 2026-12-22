// the default title of a discussion: the first words of its first question
export const DEFAULT_TITLE_LENGTH = 60;

// the longest name a visitor can give a discussion
export const MAX_TITLE_LENGTH = 100;

export const discussionTitle = (question: string): string => {
    const text = question.replace(/\s+/g, ' ').trim();
    if (text.length <= DEFAULT_TITLE_LENGTH) {
        return text;
    }
    const cut = text.slice(0, DEFAULT_TITLE_LENGTH);
    // the cut ends a word when the next character is a space
    if (text[DEFAULT_TITLE_LENGTH] === ' ') {
        return cut;
    }
    const lastSpace = cut.lastIndexOf(' ');
    // a single word longer than the title is cut anyway
    return lastSpace > 0 ? cut.slice(0, lastSpace) : cut;
};

// a name given by the visitor, or null when it is blank
export const normalizeTitle = (input: string): string | null => {
    const title = input.trim().slice(0, MAX_TITLE_LENGTH).trim();
    return title || null;
};
