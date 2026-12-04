import { describe,it,expect,vi } from 'vitest';
import { CONSTRUCTION_ADDON_NET,CONSTRUCTION_ADDON_GROSS_ORE,addonBillingLabel } from './construction-addon';
import { ensureConstructionAddonPrice, resolveAddonDeal } from './construction-addon.server';
import { activationPrice } from './addon-bundle';
import type { createStripeClient } from './stripe.server';
describe('gemensamt byggtillägg',()=>{
 it('nya köp kostar 229 kr exklusive moms och debiterar 28625 öre inklusive moms',()=>{expect(CONSTRUCTION_ADDON_NET).toBe(229);expect(CONSTRUCTION_ADDON_GROSS_ORE).toBe(28625);});
 it('befintligt pris visas som 149 även när försäljningspriset är 229',()=>{expect(addonBillingLabel(18625)).toContain('149 kr/mån');});
 it('byter endast försäljningspriset, aldrig befintliga abonnemang',async()=>{
  const oldPrice={id:'price_old',unit_amount:18625,product:'prod_existing',currency:'sek',recurring:{interval:'month'},tax_behavior:'inclusive'};
  const updateSubscription=vi.fn();const updatePrice=vi.fn();const create=vi.fn().mockResolvedValue({id:'price_new',unit_amount:28625});
  const stripe={prices:{list:vi.fn().mockResolvedValue({data:[oldPrice]}),create,update:updatePrice},subscriptions:{update:updateSubscription}};
  await ensureConstructionAddonPrice(stripe as unknown as ReturnType<typeof createStripeClient>);
  expect(create).toHaveBeenCalledWith(expect.objectContaining({product:'prod_existing',unit_amount:28625,transfer_lookup_key:true}));expect(updateSubscription).not.toHaveBeenCalled();expect(updatePrice).not.toHaveBeenCalled();expect(oldPrice.unit_amount).toBe(18625);
 });
 it('återaktivering använder det nya försäljningspriset',async()=>{const create=vi.fn().mockResolvedValue({unit_amount:28625});const stripe={prices:{list:vi.fn().mockResolvedValue({data:[{product:'prod_existing',unit_amount:18625}]}),create}};const price=await ensureConstructionAddonPrice(stripe as unknown as ReturnType<typeof createStripeClient>);expect(price.unit_amount).toBe(28625);});
 it('koden Rickardssonbygg ger tillägget för 99 kr exkl. moms oavsett skiftläge, okänd kod ger inget',()=>{
  expect(resolveAddonDeal(' Rickardssonbygg ')).toMatchObject({net:99,grossOre:12375});expect(resolveAddonDeal('rickardssonbygg')?.net).toBe(99);expect(resolveAddonDeal('ANNAN')).toBeNull();expect(resolveAddonDeal('')).toBeNull();
 });
 it('koden sänker bara tillägget: projektet kostar fortfarande 299 kr',()=>{
  expect(activationPrice(true,99).net).toBe(398);expect(activationPrice(true,99).grossOre).toBe(37375+12375);expect(activationPrice(false,99).net).toBe(299);expect(activationPrice(false,99).grossOre).toBe(37375);
 });
 it('koden får ett eget löpande pris och rör inte ordinarie försäljningspris',async()=>{
  const standard={id:'price_std',unit_amount:28625,product:'prod_existing',currency:'sek',recurring:{interval:'month'},tax_behavior:'inclusive'};
  const list=vi.fn(async({lookup_keys}:{lookup_keys:string[]})=>({data:lookup_keys[0]==='byggliggaren_documents_addon_monthly_vat'?[standard]:[]}));
  const create=vi.fn().mockResolvedValue({id:'price_code',unit_amount:12375});
  const stripe={prices:{list,create}};
  const price=await ensureConstructionAddonPrice(stripe as unknown as ReturnType<typeof createStripeClient>,resolveAddonDeal('Rickardssonbygg'));
  expect(price.id).toBe('price_code');expect(create).toHaveBeenCalledTimes(1);
  expect(create).toHaveBeenCalledWith(expect.objectContaining({product:'prod_existing',unit_amount:12375,recurring:{interval:'month'},lookup_key:'byggliggaren_documents_addon_rickardssonbygg_monthly_vat'}));
 });
});
