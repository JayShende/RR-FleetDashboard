import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function TruckDetailNotFound() {
  return (
    <section aria-labelledby="truck-not-found-heading" className="min-w-0 space-y-4">
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle id="truck-not-found-heading">Truck not found</CardTitle>
          <CardDescription>
            The requested truck ID is invalid or no longer available in the
            current fleet snapshot.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/fleet" className={buttonVariants({ variant: "default" })}>
            Back to fleet explorer
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}
