import { RpcEndpointsCard } from "@/components/rpc-endpoints-card"
import { ServiceDetailsDrawer } from "@/components/service-details-drawer"

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[linear-gradient(180deg,#f8fafc_0%,#f5fff9_52%,#f7fbff_100%)] text-foreground">
      <section className="relative flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.055)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.055)_1px,transparent_1px)] bg-[size:46px_46px] [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />

        <div className="relative flex w-full max-w-4xl flex-col items-center gap-7">
          <div className="w-full text-center">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-700">
              Public RPC Service
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-normal text-slate-950 sm:text-4xl">
              EasyTier 公共打洞服务
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600">
              连接地址是首要信息。服务仅提供打洞，不提供中转。
            </p>
          </div>

          <RpcEndpointsCard />

          <ServiceDetailsDrawer />
        </div>
      </section>
    </main>
  )
}
