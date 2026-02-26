export default function BlogPostPage({ params }: { params: { slug: string } }) {
  return (
    <main className="max-w-3xl mx-auto px-6 py-20">
      <h1 className="text-3xl font-bold text-white mb-4">Blog Post</h1>
      <p className="text-gray-400">Coming soon: {params.slug}</p>
    </main>
  );
}
