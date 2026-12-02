"use client"

export function FeatureShowcase() {
  const features = [
    {
      title: "Secure Encryption",
      description: "AES-256 encryption with server-side decryption",
      icon: "🔒",
    },
    {
      title: "Multi-Platform Support",
      description: "Groq, OpenRouter, HuggingFace, Subscribe.dev",
      icon: "🌐",
    },
    {
      title: "Universal API",
      description: "Single endpoint for any model, any platform",
      icon: "⚡",
    },
    {
      title: "Free Forever",
      description: "No KMS costs, serverless architecture",
      icon: "💰",
    },
    {
      title: "Call History",
      description: "Track all API calls for debugging",
      icon: "📊",
    },
    {
      title: "Developer Friendly",
      description: "Simple REST API, comprehensive docs",
      icon: "💻",
    },
  ]

  return (
    <div className="grid grid-cols-3 gap-6 py-12">
      {features.map((feature, i) => (
        <div
          key={i}
          className="p-6 border-2 border-light-gray rounded-lg hover:border-safety-orange transition-all cursor-pointer group"
        >
          <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">{feature.icon}</div>
          <h3 className="font-bold mb-2 text-sm">{feature.title}</h3>
          <p className="text-xs text-dark-gray">{feature.description}</p>
        </div>
      ))}
    </div>
  )
}
