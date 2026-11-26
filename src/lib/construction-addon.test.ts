import { describe,it,expect,vi } from 'vitest';
import { CONSTRUCTION_ADDON_NET,CONSTRUCTION_ADDON_GROSS_ORE,addonBillingLabel } from './construction-addon';
import { ensureConstructionAddonPrice } from './construction-addon.server';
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
});
