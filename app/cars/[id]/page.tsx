import { notFound } from "next/navigation";
import { Metadata } from "next";
import { VEHICLES, getSimilarVehicles, getVehicleById } from "@/lib/mock-data";
import { formatPrice } from "@/lib/utils";
import { VehicleDetailClient } from "@/components/cars/vehicle-detail-client";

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
    return { title: "Vehicle Not Found | AutoTrust" };
  }
  return {
    title: `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim} — ${formatPrice(vehicle.price)} | AutoTrust`,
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

  if (!vehicle) {
    notFound();
  }

  const similarVehicles = getSimilarVehicles(vehicle, 4);

  return (
    <VehicleDetailClient
      vehicle={vehicle}
      similarVehicles={similarVehicles}
    />
  );
}
