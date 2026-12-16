import type { Catalog, Material } from '../catalog'
import { About } from '../components/About'
import { Benefits } from '../components/Benefits'
import { Categories } from '../components/Categories'
import { Featured } from '../components/Featured'
import { Hero } from '../components/Hero'
import { HowItWorks } from '../components/HowItWorks'

export function Home({ data, failed, retry, download }: { data?: Catalog; failed: boolean; retry: () => void; download: (material: Material) => void }) {
  return <><Hero /><Benefits /><Categories categories={data?.categories ?? []} /><HowItWorks />
    <Featured materials={data?.materials} failed={failed} retry={retry} onDownload={download} /><About /></>
}
