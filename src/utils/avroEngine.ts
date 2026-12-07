import { ConditionalRule, PhoneticRule } from '../types/keyboard';

const BANGLA_CONSONANTS = new Set([
  'ক', 'খ', 'গ', 'ঘ', 'ঙ',
  'চ', 'ছ', 'জ', 'ঝ', 'ঞ',
  'ট', 'ঠ', 'ড', 'ঢ', 'ণ',
  'ত', 'থ', 'দ', 'ধ', 'ন',
  'প', 'ফ', 'ব', 'ভ', 'ম',
  'য', 'র', 'ল', 'শ', 'ষ', 'স', 'হ',
  'ড়', 'ঢ়', 'য়', 'ড়', 'ঢ়', 'য়', 'ৎ',
]);

const BANGLA_VOWELS = new Set([
  'অ', 'আ', 'ই', 'ঈ', 'উ', 'ঊ', 'ঋ', 'এ', 'ঐ', 'ও', 'ঔ',
  'া', 'ি', 'ী', 'ু', 'ূ', 'ৃ', 'ে', 'ৈ', 'ো', 'ৌ',
]);

export function isBanglaConsonant(char: string): boolean {
  if (!char) return false;
  return BANGLA_CONSONANTS.has(char);
}

export function isBanglaVowel(char: string): boolean {
  if (!char) return false;
  return BANGLA_VOWELS.has(char);
}

export interface PhoneticStepTrace {
  token: string;
  output: string;
  rulePattern: string;
  category: string;
}

export interface PhoneticConversionResult {
  output: string;
  traces: PhoneticStepTrace[];
  suggestions: string[];
}

const COMMON_BANGLA_SUGGESTIONS: Array<{ roman: string; bangla: string }> = [
  { roman: 'ami', bangla: 'আমি' },
  { roman: 'amra', bangla: 'আমরা' },
  { roman: 'tumi', bangla: 'তুমি' },
  { roman: 'apni', bangla: 'আপনি' },
  { roman: 'bangla', bangla: 'বাংলা' },
  { roman: 'bangladesh', bangla: 'বাংলাদেশ' },
  { roman: 'dhaka', bangla: 'ঢাকা' },
  { roman: 'dhonnobad', bangla: 'ধন্যবাদ' },
  { roman: 'bhalobashi', bangla: 'ভালোবাসি' },
  { roman: 'kemon', bangla: 'কেমন' },
  { roman: 'achen', bangla: 'আছেন' },
  { roman: 'bhalo', bangla: 'ভালো' },
  { roman: 'shuvo', bangla: 'শুভ' },
  { roman: 'sokal', bangla: 'সকাল' },
  { roman: 'rat', bangla: 'রাত' },
  { roman: 'bondhu', bangla: 'বন্ধু' },
  { roman: 'ekhon', bangla: 'এখন' },
  { roman: 'kothay', bangla: 'কোথায়' },
  { roman: 'ki', bangla: 'কি' },
  { roman: 'keno', bangla: 'কেন' },
  { roman: 'somoy', bangla: 'সময়' },
  { roman: 'kotha', bangla: 'কথা' },
  { roman: 'desh', bangla: 'দেশ' },
  { roman: 'manush', bangla: 'মানুষ' },
  { roman: 'kobita', bangla: 'কবিতা' },
  { roman: 'gaan', bangla: 'গান' },
  { roman: 'bhasha', bangla: 'ভাষা' },
  { roman: 'swadhin', bangla: 'স্বাধীন' },
  { roman: 'prothom', bangla: 'প্রথম' },
  { roman: 'sundor', bangla: 'সুন্দর' },
];

/**
 * Converts an Avro-style phonetic Roman string to Bangla Unicode
 * using active user-customizable PhoneticRules, automatic কার placement,
 * hasant joining for consonant clusters (যুক্তবর্ণ), and ফলা rules.
 */
export function convertPhoneticToBangla(
  input: string,
  rules: PhoneticRule[],
  autoHasantJoin = true
): PhoneticConversionResult {
  if (!input) {
    return { output: '', traces: [], suggestions: [] };
  }

  const enabledRules = [...rules]
    .filter((r) => r.enabled && r.pattern.length > 0)
    .sort((a, b) => {
      if (b.pattern.length !== a.pattern.length) {
        return b.pattern.length - a.pattern.length;
      }
      return b.priority - a.priority;
    });

  // Check exact shortcut match first
  const lowerInput = input.toLowerCase();
  const exactShortcut = enabledRules.find(
    (r) => r.category === 'shortcut' && r.pattern.toLowerCase() === lowerInput
  );
  if (exactShortcut) {
    return {
      output: exactShortcut.output,
      traces: [
        {
          token: input,
          output: exactShortcut.output,
          rulePattern: exactShortcut.pattern,
          category: 'shortcut',
        },
      ],
      suggestions: [exactShortcut.output],
    };
  }

  let output = '';
  const traces: PhoneticStepTrace[] = [];
  let idx = 0;
  let prevWasConsonant = false;
  let prevWasImplicitO = false;

  while (idx < input.length) {
    const remaining = input.slice(idx);

    // Explicit hasant joiner `,,`
    if (remaining.startsWith(',,')) {
      output += '্';
      traces.push({ token: ',,', output: '্', rulePattern: ',,', category: 'fola' });
      idx += 2;
      prevWasConsonant = false;
      prevWasImplicitO = false;
      continue;
    }

    // Find longest matching rule (case-sensitive first, then case-insensitive fallback for shortcuts/lowercase)
    let matched: PhoneticRule | undefined = enabledRules.find(
      (r) => r.category !== 'shortcut' && remaining.startsWith(r.pattern)
    );
    if (!matched) {
      matched = enabledRules.find(
        (r) =>
          r.category !== 'shortcut' &&
          remaining.toLowerCase().startsWith(r.pattern.toLowerCase()) &&
          r.pattern === r.pattern.toLowerCase()
      );
    }

    if (!matched) {
      const ch = input[idx];
      output += ch;
      traces.push({ token: ch, output: ch, rulePattern: 'literal', category: 'punctuation' });
      idx += 1;
      prevWasConsonant = false;
      prevWasImplicitO = false;
      continue;
    }

    const token = remaining.slice(0, matched.pattern.length);

    if (matched.category === 'vowel') {
      if (prevWasConsonant) {
        // Handle 'o' after consonant -> cancels implicit 'অ' (no explicit kar needed unless explicit 'O')
        if (matched.pattern === 'o') {
          traces.push({
            token,
            output: '',
            rulePattern: 'o (inherent vowel)',
            category: 'kar',
          });
          prevWasImplicitO = true;
          prevWasConsonant = false;
          idx += token.length;
          continue;
        }
        const kar = matched.karOutput ?? matched.output;
        output += kar;
        traces.push({
          token,
          output: kar,
          rulePattern: `${matched.pattern} (kar)`,
          category: 'kar',
        });
        prevWasConsonant = false;
        prevWasImplicitO = false;
        idx += token.length;
        continue;
      }

      // Standalone vowel at start or after another vowel
      output += matched.output;
      traces.push({
        token,
        output: matched.output,
        rulePattern: matched.pattern,
        category: 'vowel',
      });
      prevWasConsonant = false;
      prevWasImplicitO = false;
      idx += token.length;
      continue;
    }

    if (matched.category === 'consonant' || matched.category === 'juktakshar') {
      // Automatic juktakshar / fola if previous token was a consonant with no vowel between
      if (autoHasantJoin && prevWasConsonant && !prevWasImplicitO) {
        // Special Fola handling: য-ফলা (y/Z), র-ফলা (r), ব-ফলা (w)
        if (matched.pattern === 'Z' || matched.pattern === 'y') {
          output += '্য';
          traces.push({
            token,
            output: '্য',
            rulePattern: `${matched.pattern} (য-ফলা)`,
            category: 'fola',
          });
          prevWasConsonant = true;
          prevWasImplicitO = false;
          idx += token.length;
          continue;
        }
        if (matched.pattern === 'w') {
          output += '্ব';
          traces.push({
            token,
            output: '্ব',
            rulePattern: 'w (ব-ফলা)',
            category: 'fola',
          });
          prevWasConsonant = true;
          prevWasImplicitO = false;
          idx += token.length;
          continue;
        }
      }

      output += matched.output;
      traces.push({
        token,
        output: matched.output,
        rulePattern: matched.pattern,
        category: matched.category,
      });
      prevWasConsonant = true;
      prevWasImplicitO = false;
      idx += token.length;
      continue;
    }

    // Kar, Fola, Punctuation
    output += matched.output;
    traces.push({
      token,
      output: matched.output,
      rulePattern: matched.pattern,
      category: matched.category,
    });
    prevWasConsonant = false;
    prevWasImplicitO = false;
    idx += token.length;
  }

  // Generate candidate suggestions
  const suggestions = new Set<string>();
  if (output) suggestions.add(output);

  for (const item of COMMON_BANGLA_SUGGESTIONS) {
    if (item.roman.startsWith(lowerInput) && lowerInput.length >= 1) {
      suggestions.add(item.bangla);
    }
  }
  for (const r of enabledRules) {
    if (r.category === 'shortcut' && r.pattern.toLowerCase().startsWith(lowerInput)) {
      suggestions.add(r.output);
    }
  }

  return {
    output,
    traces,
    suggestions: Array.from(suggestions).slice(0, 5),
  };
}

/**
 * Evaluates user-defined conditional key mapping rules before committing a character.
 */
export function evaluateConditionalRules(
  triggerKey: string,
  textBeforeCursor: string,
  rules: ConditionalRule[]
): string | null {
  const lastChar = textBeforeCursor.slice(-1);

  for (const rule of rules) {
    if (!rule.enabled) continue;
    if (rule.triggerKey !== triggerKey) continue;

    if (rule.conditionType === 'word_start') {
      if (!lastChar || /\s/.test(lastChar)) {
        return rule.output;
      }
    } else if (rule.conditionType === 'after_consonant') {
      if (isBanglaConsonant(lastChar)) {
        return rule.output;
      }
    } else if (rule.conditionType === 'after_vowel') {
      if (isBanglaVowel(lastChar)) {
        return rule.output;
      }
    } else if (rule.conditionType === 'after_char') {
      if (rule.conditionValue && textBeforeCursor.endsWith(rule.conditionValue)) {
        return rule.output;
      }
    }
  }

  return null;
}
