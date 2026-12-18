import { citingSentence } from './citingSentence';
import { renderAnswer } from './renderAnswer';

const documents = [
    { uri: 'uid:/aaa', title: 'A' },
    { uri: 'uid:/bbb', title: 'B' },
];

const chipOf = (content: string, n = 0) => {
    const answer = document.createElement('div');
    answer.innerHTML = renderAnswer(content, documents).html;
    document.body.appendChild(answer);
    return answer.querySelectorAll('.ai-search-citation')[n];
};

const sentenceOf = (content: string, n = 0) =>
    citingSentence(chipOf(content, n)).toString();

describe('citingSentence', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('starts after the previous sentence', () => {
        expect(sentenceOf('First claim. Second claim [uid:/aaa]. Third.')).toBe(
            'Second claim A',
        );
    });

    it('skips the sentence end right before the chip', () => {
        expect(sentenceOf('First claim. Second claim. [uid:/aaa] Third.')).toBe(
            'Second claim. A',
        );
    });

    it('starts at the block start without a previous sentence end', () => {
        expect(sentenceOf('Only claim [uid:/aaa]')).toBe('Only claim A');
    });

    it('does not cut at another chip', () => {
        expect(sentenceOf('One [uid:/bbb] and two [uid:/aaa].', 1)).toBe(
            'One B and two A',
        );
    });

    it('spans bold text and links', () => {
        expect(
            sentenceOf(
                'Before. A **bold** [link](https://x.org) claim [uid:/aaa].',
            ),
        ).toBe('A bold link claim A');
    });

    it('stays inside its list item', () => {
        expect(sentenceOf('- first item.\n- second item [uid:/aaa]')).toBe(
            'second item A',
        );
    });

    it('handles ! ? and …', () => {
        expect(sentenceOf('Really? Yes… Sure! Claim [uid:/aaa].')).toBe(
            'Claim A',
        );
    });

    it('ignores the periods of a formula', () => {
        const sentence = sentenceOf(
            'Before. Value \\(3. 5\\) here [uid:/aaa].',
        );
        expect(sentence.startsWith('Value')).toBe(true);
        expect(sentence).toContain('here');
    });

    it('ends after the +N of a group', () => {
        expect(sentenceOf('Claim [uid:/aaa, uid:/bbb].')).toBe('Claim A+1');
    });
});
