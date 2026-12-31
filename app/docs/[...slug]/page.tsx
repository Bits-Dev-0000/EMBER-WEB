import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import NotFound from '@/components/NotFound';
import { mdxComponents } from '@/components/MdxComponents';
import { getSection } from '@/lib/docs';
import { source } from '@/lib/source';

export async function generateStaticParams() {
  return source.generateParams().filter((params) => params.slug && params.slug.length > 0);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string[] }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) {
    return { title: slug.length === 1 && !getSection(slug[0]) ? 'Section not found' : 'Document not found' };
  }
  return {
    title: page.data.title,
    description: page.data.description,
  };
}

export default async function DocPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;

  if (slug.length === 1) {
    const section = getSection(slug[0]);
    if (section) {
      redirect(`/docs/${section.id}/${section.docs[0].slug}`);
    }
    return (
      <NotFound
        title="Section not found"
        message="There is no documentation section at this address."
      />
    );
  }

  const page = source.getPage(slug);
  if (!page) {
    return (
      <NotFound
        title="Document not found"
        message="That documentation page does not exist. Browse the docs index to find what you need."
      />
    );
  }

  const data = await page.data.load();
  const MDX = data.body;

  return (
    <DocsPage toc={data.toc} breadcrumb={{ enabled: true }}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody className="docs-prose">
        <MDX components={mdxComponents} />
      </DocsBody>
    </DocsPage>
  );
}
