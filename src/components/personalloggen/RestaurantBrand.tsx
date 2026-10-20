import wordmark from "@/assets/restaurangboken-wordmark.jpg.asset.json";
import symbol from "@/assets/restaurangboken-symbol.png.asset.json";

export function RestaurantBrand() {
  return <img src={wordmark.url} alt="Restaurangboken – schema, stämpelklocka och personalliggare" width={1823} height={258} className="restaurant-wordmark block" />;
}

export function RestaurantStartupMark() {
  return (
    <div className="theme-loggen restaurant-startup flex flex-col items-center gap-5">
      <div className="restaurant-startup-symbol flex h-24 w-24 items-center justify-center rounded-lg bg-loggen-banner">
        <img src={symbol.url} alt="" width={80} height={80} className="h-20 w-20" />
      </div>
      <span className="font-semibold text-foreground">restaurangboken.se</span>
      <span className="restaurant-startup-line h-0.5 w-16 overflow-hidden rounded-full bg-border" />
    </div>
  );
}