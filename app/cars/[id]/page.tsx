import { Metadata } from "next";
import { VEHICLES, getSimilarVehicles, getVehicleById } from "@/lib/mock-data";
import { formatPrice } from "@/lib/utils";
import { VehicleDetailLoader } from "@/components/cars/vehicle-detail-loader";

export function generateStaticParams() {
  return VEHICLES.map((vehicle) => ({ id: vehicle.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const vehicle = getVehicleById(id);
  if (!vehicle) {
    return { title: "Vehicle Details | AutoTrust PH" };
  }
  return {
    title: `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim} — ${formatPrice(vehicle.price)} | AutoTrust PH`,
    description: vehicle.description,
  };
}

export default async function VehicleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const vehicle = getVehicleById(id);
  const similarVehicles = vehicle ? getSimilarVehicles(vehicle, 4) : [];

  return (
    <VehicleDetailLoader
      id={id}
      initialVehicle={vehicle}
      initialSimilar={similarVehicles}
    />
  );
}
