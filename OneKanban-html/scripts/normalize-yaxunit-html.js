/**
 * Та же нормализация, что НормализоватьТекстHTMLДляСравнения в канбан_Тесты.
 * Идентификаторы проектов, задач, статусов и ошибок не меняются.
 * Повторный вызов не меняет уже нормализованный текст.
 */

const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';

function classUserPattern() {
    return new RegExp('user(' + UUID + ') user_name([^\\s"<]+)', 'g');
}

function currentUserPattern() {
    return new RegExp(
        '"currentuserid"\\s*:\\s*"(' + UUID + ')"[\\s\\S]{0,120}?"currentusername"\\s*:\\s*"([^"]+)"',
        'g'
    );
}

/**
 * @param {string} text
 * @returns {string}
 */
function normalizeYaxunitHtml(text) {
    let result = String(text);
    result = result.replace(/[\u00a4\u00a0]/g, ' ');
    result = result.replace(/\r\n/g, '\n');
    result = result.trim();
    result = result.replace(/v8config:\/\/[a-f0-9]{40}/g, '');

    const replacements = new Map();
    for (const match of result.matchAll(classUserPattern())) {
        if (!replacements.has(match[1])) {
            replacements.set(match[1], 'user:' + match[2]);
        }
    }
    for (const match of result.matchAll(currentUserPattern())) {
        if (!replacements.has(match[1])) {
            replacements.set(match[1], 'user:' + match[2].replace(/ /g, '_'));
        }
    }
    for (const [uuid, token] of replacements) {
        result = result.replace(new RegExp(uuid, 'gi'), token);
    }
    return result.trim();
}

module.exports = { normalizeYaxunitHtml };
