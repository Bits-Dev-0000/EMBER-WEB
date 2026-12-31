import CodeBlock from '@/components/CodeBlock';
import { highlightCode } from '@/lib/highlight';

export async function MarkdownCode({ code, language = 'text' }: { code: string; language?: string }) {
  const html = await highlightCode(code, language);
  return <CodeBlock language={language} code={code} html={html} />;
}

export default MarkdownCode;
