import { useState } from "react";
import { ActivityIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { RefreshButton } from "@/components/RefreshButton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import FarmView from "@/modules/farm/view";
import PoolView from "@/modules/pool/view";
import ServiceView from "@/modules/service/view";

export default function MonitorView() {
  const [tab, setTab] = useState("service");
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = () => {
    setRefreshing(true);
    setRefreshKey((key) => key + 1);
    window.setTimeout(() => setRefreshing(false), 600);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Pemantauan"
        description="Layanan hop, pool akun, dan farm dalam satu halaman."
      >
        <RefreshButton loading={refreshing} onRefresh={refresh} />
      </PageHeader>

      <Tabs value={tab} onValueChange={(next) => typeof next === "string" && setTab(next)}>
        <TabsList className="h-auto w-full flex-wrap justify-start">
          <TabsTrigger value="service">
            <ActivityIcon className="size-3.5" />
            Layanan
          </TabsTrigger>
          <TabsTrigger value="pool">Pool Akun</TabsTrigger>
          <TabsTrigger value="farm">Farm</TabsTrigger>
        </TabsList>
        <TabsContent value="service">
          <ServiceView key={`service-${refreshKey}`} embedded />
        </TabsContent>
        <TabsContent value="pool">
          <PoolView key={`pool-${refreshKey}`} embedded />
        </TabsContent>
        <TabsContent value="farm">
          <FarmView key={`farm-${refreshKey}`} embedded />
        </TabsContent>
      </Tabs>
    </div>
  );
}
