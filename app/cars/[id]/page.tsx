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
  const title = `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim} — ${formatPrice(vehicle.price)}`;
  return {
    title,
    description: vehicle.description,
    openGraph: {
      title: `${title} | AutoTrust PH`,
      description: vehicle.description,
      images: vehicle.images[0]
        ? [
            {
              url: vehicle.images[0],
              width: 1200,
              height: 750,
              alt: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
            },
          ]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | AutoTrust PH`,
      description: vehicle.description,
      images: vehicle.images[0] ? [vehicle.images[0]] : [],
    },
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
