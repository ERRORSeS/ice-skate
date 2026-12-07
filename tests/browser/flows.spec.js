import {test,expect} from '@playwright/test';
test('builder, illegal practice, profile changes, save/load and competition protocols',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');
 await expect(page.locator('.legal-status')).toContainText('LEGAL PROGRAM');
 await page.locator('[data-action=skate]').click();
 await expect(page.locator('.performance-card')).toHaveCount(7);
 await expect(page.locator('.score-summary')).not.toContainText('NaN');
 await page.getByRole('button',{name:'VIEW PROTOCOL'}).click();await expect(page.locator('.protocol tbody tr')).toHaveCount(7);
 await page.getByRole('button',{name:'BUILD PROGRAM',exact:false}).first().click();
 await page.getByRole('combobox',{name:'Element 3 jump 1',exact:true}).selectOption('3F');
 await expect(page.locator('.legal-status')).toContainText('ILLEGAL PROGRAM');
 await expect(page.locator('[data-action=skate]')).toBeDisabled();
 await page.getByRole('button',{name:'PRACTICE / WHAT IF'}).click();await expect(page.locator('.practice-notice')).toBeVisible();await expect(page.locator('.performance-card').nth(2)).toContainText('*');
 await page.locator('[data-tab="BUILD PROGRAM"]').click();await page.getByRole('button',{name:'Reset layout'}).click();
 await page.getByRole('textbox',{name:'Name',exact:true}).fill('Test Skater');await page.getByRole('textbox',{name:'Name',exact:true}).blur();
 await page.getByRole('button',{name:'SAVE PROGRAM'}).click();await expect(page.locator('#program-code')).toHaveValue(/^ICE2\./);await page.getByRole('button',{name:'DONE',exact:true}).click();
 await page.getByRole('textbox',{name:'Name',exact:true}).fill('Changed');await page.getByRole('textbox',{name:'Name',exact:true}).blur();
 await page.locator('[data-tab="CREATE SKATER"]').click();await page.getByRole('button',{name:'LOAD SAVED PROGRAM'}).click();await expect(page.getByRole('textbox',{name:'Name',exact:true})).toHaveValue('Test Skater');
 await page.locator('[data-tab="COMPETITION"]').click();await page.locator('[data-setting=size]').selectOption('6');await page.getByRole('button',{name:'SIMULATE COMPETITION'}).click();
 await expect(page.locator('.standings tbody tr')).toHaveCount(6);await expect(page.locator('.player-row')).toContainText('Test Skater');
 await page.locator('.standings tbody [data-npc-seg="FS"]').first().click();await expect(page.locator('#npc-protocol .protocol tbody tr')).toHaveCount(11);
 await page.getByRole('button',{name:'SHORT PROGRAM RESULTS',exact:true}).click();await expect(page.locator('.standings tbody tr')).toHaveCount(6);
 expect(errors).toEqual([]);
});
test('seeded results reproduce and live mode reveals elements',async({page})=>{
 await page.goto('/');await page.getByText('Seed ⌁',{exact:true}).click();await page.getByRole('textbox',{name:'Random seed'}).fill('browser-seed');await page.getByRole('textbox',{name:'Random seed'}).blur();
 await page.locator('[data-action=skate]').click();const first=await page.locator('.performance-grid').innerText();
 await page.locator('[data-action=skate]').click();expect(await page.locator('.performance-grid').innerText()).toBe(first);
 await page.locator('[data-setting=speed]').selectOption('LIVE SIMULATION');await page.locator('[data-action=skate]').click();
 await expect(page.locator('.live-banner')).toBeVisible();await expect(page.locator('.performance-card')).toHaveCount(0);
 await expect(page.locator('.performance-card')).toHaveCount(1,{timeout:3000});await page.getByRole('button',{name:'Skip to results'}).click();await expect(page.locator('.performance-card')).toHaveCount(7);await expect(page.locator('.live-banner')).toHaveCount(0);
});
for(const width of [1440,834,390])test(`responsive layout at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:`/workspace/scratch/ice-${width}.png`,fullPage:true});
 await page.locator('[data-tab="SIMULATE"]').click();await page.locator('[data-action=skate]').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.locator('[data-tab="COMPETITION"]').click();await page.getByRole('button',{name:'SIMULATE COMPETITION'}).click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('save code exports and imports a distinct profile',async({page})=>{
 await page.goto('/');await page.locator('[data-action=save]').click();const code=await page.locator('#program-code').inputValue();expect(code).toMatch(/^ICE2\./);await page.getByRole('button',{name:'DONE',exact:true}).click();
 await page.locator('[data-skater=name]').fill('Different');await page.locator('[data-skater=name]').blur();await page.locator('[data-action=import-code]').click();await page.locator('#program-code').fill('bad code');await page.getByRole('button',{name:'IMPORT PROGRAM',exact:true}).click();await expect(page.locator('.code-error')).toContainText('valid');await page.locator('#program-code').fill(code);await page.getByRole('button',{name:'IMPORT PROGRAM',exact:true}).click();await expect(page.locator('[data-skater=name]')).toHaveValue('Alex Morgan');
});
test('program-only mode hides stats and retains results and layout codes',async({page})=>{
 await page.goto('/');await page.locator('[data-setting=programOnly]').check();await expect(page.locator('.skater-panel')).toHaveCount(0);await expect(page.locator('[data-tab="CREATE SKATER"]')).toHaveCount(0);await expect(page.locator('[data-setting=level]').first()).toBeVisible();await page.locator('[data-action=skate]').click();await expect(page.locator('.performance-card')).toHaveCount(7);await expect(page.locator('.result-heading')).toContainText('Program results');await expect(page.locator('.result-heading')).not.toContainText('Alex Morgan');await page.locator('[data-action=save]').click();const code=await page.locator('#program-code').inputValue();await page.getByRole('button',{name:'DONE',exact:true}).click();await page.locator('[data-setting=programOnly]').uncheck();await page.locator('[data-action=import-code]').click();await page.locator('#program-code').fill(code);await page.getByRole('button',{name:'IMPORT PROGRAM',exact:true}).click();await expect(page.locator('[data-setting=programOnly]')).toBeChecked();await page.locator('[data-tab="BUILD PROGRAM"]').click();await expect(page.locator('.skater-panel')).toHaveCount(0);
});
test('program-only competition accepts multiple program sets',async({page})=>{await page.goto('/');await page.locator('[data-setting=programOnly]').check();await page.locator('[data-tab="COMPETITION"]').click();await page.locator('[data-setting=size]').selectOption('6');await page.locator('[data-action=add-current-entry]').click();await page.locator('[data-setting=entryName]').fill('Second layout');await page.locator('[data-setting=entryName]').blur();await page.locator('[data-action=add-current-entry]').click();await expect(page.locator('.queued-entries li')).toHaveCount(2);await page.locator('[data-action=run-competition]').click();await expect(page.locator('.standings tbody tr')).toHaveCount(6);await expect(page.locator('.standings .player-row')).toHaveCount(2);await page.locator('.standings .player-row [data-npc-seg=FS]').first().click();await expect(page.locator('#npc-protocol .protocol tbody tr')).toHaveCount(11);});
test('novice FS-only rules, qualification, custom presets and saved competition history',async({page})=>{
 await page.goto('/');await page.locator('[data-setting=programOnly]').check();await page.locator('.mode-setting [data-setting=level]').selectOption('Basic Novice Women');await page.locator('[data-action=template]').click();await expect(page.locator('.legal-status')).toContainText('LEGAL PROGRAM');await expect(page.locator('[data-segment=SP]')).toHaveCount(0);await page.locator('[data-action=skate]').click();await expect(page.locator('.performance-card')).toHaveCount(8);await expect(page.locator('.pcs-row')).toContainText('1.67');await page.locator('[data-tab=COMPETITION]').click();await page.locator('[data-setting=size]').selectOption('6');await page.locator('[data-action=run-competition]').click();await expect(page.locator('.standings tbody tr')).toHaveCount(6);await expect(page.locator('[data-stage="SHORT PROGRAM RESULTS"]')).toHaveCount(0);const scores=await page.locator('.standings tbody').innerText();await page.reload();await page.locator('[data-tab=COMPETITION]').click();await page.locator('[data-history]').selectOption('0');expect(await page.locator('.standings tbody').innerText()).toBe(scores);
 await page.locator('[data-tab="BUILD PROGRAM"]').click();await page.locator('.mode-setting [data-setting=level]').selectOption('Custom Women');await page.locator('.regulation-editor summary').click();await page.locator('[data-rule=pcsFactor]').fill('1.5');await page.locator('[data-rule=pcsFactor]').blur();await expect(page.locator('.regulation-editor summary')).toContainText('CUSTOM GAMEPLAY');
});
