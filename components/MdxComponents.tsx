import Link from 'next/link';
import { isValidElement, type ComponentProps, type ReactNode } from 'react';
import CodeBlock from '@/components/CodeBlock';
import { resolveHref } from '@/lib/docs';
import { highlightCode } from '@/lib/highlight';

function collectText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(collectText).join('');
  if (isValidElement(node)) {
    return collectText((node.props as { children?: ReactNode }).children);
  }
  return '';
}

function Anchor({ href = '', children }: ComponentProps<'a'>) {
  const target = resolveHref(href);

  if (target.kind === 'internal') {
    return <Link href={target.href}>{children}</Link>;
  }
  if (target.kind === 'external') {
    return (
      <a href={target.href} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  }
  if (target.kind === 'hash') {
    return <a href={target.href}>{children}</a>;
  }
  return (
    <span className="text-zinc-400" title={href ? `Not included in this site: ${href}` : undefined}>
      {children}
    </span>
  );
}

async function Pre({ children }: ComponentProps<'pre'> & { node?: unknown }) {
  let language = '';
  let code = '';

  if (isValidElement(children)) {
    const props = children.props as { className?: string; children?: ReactNode };
    const match = /language-([\w+-]+)/.exec(props.className ?? '');
    language = match?.[1] ?? '';
    code = collectText(props.children).replace(/\n$/, '');
  } else {
    code = collectText(children).replace(/\n$/, '');
  }

  const html = await highlightCode(code, language);
  return <CodeBlock language={language} code={code} html={html} />;
}

function Table({ children, ...props }: ComponentProps<'table'> & { node?: unknown }) {
  return (
    <div className="table-wrap">
      <table {...props}>{children}</table>
    </div>
  );
}

export const mdxComponents = {
  a: Anchor,
  pre: Pre,
  table: Table,
};
