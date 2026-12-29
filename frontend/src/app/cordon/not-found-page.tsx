import { Link } from "react-router-dom"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { PublicLayout } from "./public-site"

export default function NotFoundPage() {
  return <PublicLayout><main className="cordon-not-found"><span>ERROR / 404</span><h1>This path has<br/><em>no boundary.</em></h1><p>The page may have moved, or the address may be incomplete.</p><div><Link className="cordon-button-secondary" to="/"><ArrowLeft size={14}/> Back to CORDON</Link><Link className="text-link" to="/features">Explore features <ArrowRight size={14}/></Link></div></main></PublicLayout>
}