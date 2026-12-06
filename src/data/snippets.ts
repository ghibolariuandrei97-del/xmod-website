// Code shown on the site. Every snippet is taken from (or reduced from) the xmod wiki and the shipped examples.

export const WELCOME = `
xmod.register("Welcome", "1.0", "Andrew")             -- plugin name, version, author

xmod.cvar.create("welcome_hp", "150")

xmod.on("client_putinserver", function(id)            -- an engine event
  xmod.msg.chat(id, "{g}[Welcome] {y}Hello {t}" .. xmod.player.name(id) .. "{y}!")
end)

xmod.on("ham:spawn:player:post", function(id)         -- a Ham hook (stock CS)
  if xmod.player.alive(id) then
    xmod.player.set_health(id, xmod.cvar.int("welcome_hp"))
  end
end)

xmod.cmd.say("/hp", "", function(id)                  -- a chat command
  xmod.msg.chat(id, "{g}[Welcome] {y}You have {t}" .. xmod.player.health(id) .. "{y} HP")
end)
`;

export const PAWN_HPK = `
#include <amxmodx>
#include <fun>
new g_hp
public plugin_init() {
    register_plugin("HP for kills", "1.0", "me")
    g_hp = register_cvar("hpk_amount", "15")
    register_event("DeathMsg", "on_death", "a")
}
public on_death() {
    new killer = read_data(1), victim = read_data(2)
    if (killer == victim || !is_user_alive(killer)) return
    new hp = min(get_user_health(killer) + get_pcvar_num(g_hp), 100)
    set_user_health(killer, hp)
    client_print(killer, print_chat, "+%d HP", get_pcvar_num(g_hp))
}
`;

export const LUA_HPK = `
xmod.register("HP for kills", "1.0", "me")
xmod.cvar.create("hpk_amount", "15")

xmod.on("message:DeathMsg", function(_, _, _, a)
  local killer, victim = a[1], a[2]
  if killer == victim or killer < 1 or not xmod.player.connected(killer)
     or not xmod.player.alive(killer) then return end
  local add = xmod.cvar.int("hpk_amount")
  xmod.player.set_health(killer, math.min(xmod.player.health(killer) + add, 100))
  xmod.msg.chat(killer, "{g}+" .. add .. " HP")
end)
`;

export const REAPI = `
-- ReGameDLL hookchains, the same hooks AMXX ReAPI uses
if xmod.reapi.available() then
  xmod.on("reapi:CBasePlayer_TakeDamage", function(victim, inflictor, attacker, damage, bits)
    if attacker == inflictor and attacker >= 1 and attacker <= xmod.maxplayers() then
      xmod.hook.set_arg(3, damage * 2)              -- double bullet damage
    end
  end)

  -- round end: win_status 1 = CT, 2 = T, 3 = draw
  xmod.on("reapi:RoundEnd:post", function(status, event, delay)
    if status == 1 then xmod.msg.chat(0, "{g}CTs won!") end
  end)
end
`;

export const QUERY = `
-- xmod_query: SQL, HTTP and sockets on worker threads; callbacks run on the game thread
local db

xmod.on("config", function()
  if db or not xmod.ext.available("query") then return end
  xmod.query.open("main", function(err, h)          -- "main" = a profile in configs/query.ini
    if err then return xmod.error(err) end           -- scripts never see the password
    db = h
    xmod.query.exec(db, "CREATE TABLE IF NOT EXISTS pts ("
        .. "steamid TEXT PRIMARY KEY, name TEXT, points INTEGER NOT NULL DEFAULT 0)",
      function(e) if e then xmod.error(e) end end)
  end)
end)
`;

export const VAULT = `
-- typed storage: numbers, strings, booleans and nested tables
local v = xmod.vault.open("rpg")

xmod.on("client_putinserver", function(id)
  if xmod.player.is_bot(id) then return end
  local d = xmod.player.data(id)
  d.save = v:get(xmod.player.steamid(id), { level = 1, xp = 0, items = {} })
  v:touch(xmod.player.steamid(id))
end)

xmod.on("client_disconnect", function(id)
  local d = xmod.player.data(id)
  if d.save then v:set(xmod.player.steamid(id), d.save) end
end)
`;

export const TRANSLATOR = `
-- lang/shop.txt uses the AMX Mod X dictionary format
xmod.register("Shop", "1.0", "Andrew")
local tr = require("translator").load("shop")

xmod.cmd.say("/shop", "", function(id)
  if xmod.player.money(id) < 1000 then return tr:chat(id, "SHOP_NO_MONEY", 1000) end
  require("menu").show(id, { title = tr(id, "SHOP_TITLE"), items = { { tr(id, "SHOP_HP"), "hp" } },
    on_select = function(pid, label) tr:chat(pid, "SHOP_BOUGHT", label) end })
end)
`;

export const METALOG = `
xmod.register("My Plugin", "1.0", "Andrew")
local log = require("metalog").new("myplugin")

log:info("loaded, %d items", 12)       -- console + data/logs/myplugin_<date>.md

xmod.on("client_putinserver", function(id)
  log:player(id, "joined")             -- Name <#userid> <STEAM_…> <T/CT/SPEC/-> hp=N
end)
`;

export const LANG_FILE = `
; addons/xmod/lang/shop.txt
[en]
SHOP_TITLE = Shop
SHOP_BOUGHT = {g}[Shop] {y}You bought {t}%s
[ro]
SHOP_TITLE = Magazin
`;

export const NEXUS_CLASSIC = `
xmod.register("myhud", "1.0", "me")
local N = require("nexus")

N.on_ready(function(id)                  -- the player's Nexus client is ready
  N.rect(id, "myhud.bg",  { anchor = "bottomleft", px = 16, py = -16, pw = 220, ph = 40,
                            color = { 0, 0, 0, 160 }, color2 = "gold", outline = true })
  N.text(id, "myhud.lvl", { anchor = "bottomleft", px = 28, py = -44, text = "Level 1",
                            color = "gold", shadow = true, layer = 1 })
  N.bar(id,  "myhud.xp",  { anchor = "bottomleft", px = 28, py = -24, pw = 196, ph = 6, value = 0,
                            color = "#4CE06A", color2 = { 255, 255, 255, 40 }, layer = 1 })
end)
`;

export const NEXUS_SERVER = `
-- server plugin
local N = require("nexus")
N.lua.file("hello", "hello/hello.lua")          -- addons/xmod/client/hello/hello.lua

N.lua.on_status(function(id, script, ok, err)
  if script == "hello" and ok then
    N.lua.send(id, "welcome", { name = xmod.player.name(id) })
  end
end)

N.lua.on("clicked", function(id, times)          -- the client only asks
  xmod.msg.chat(id, "{g}[hello] {y}you clicked " .. tostring(times) .. " times")
end)
`;

export const NEXUS_CLIENT = `
-- client script: runs on the player's PC, every frame, in a sandbox
local text, clicks = "Connecting...", 0

nx.receive("welcome", function(v) text = "Welcome, " .. v.name .. "!" end)

nx.on("key", function(key, down)
  if down and key == input.keynum("F5") then
    clicks = clicks + 1
    nx.send("clicked", clicks)
    return true                                  -- swallow F5
  end
end)

nx.on("draw", function(w, h)
  draw.rounded(w / 2 - 220, 30, 440, 50, 12, { 10, 14, 24, 190 })
  draw.text(w / 2, 55, text, { size = 22, align = "center", valign = "middle", shadow = true })
end)
`;

export const NEXUS_UI = `
local ui = nx.require("ui")

local win = ui.window { title = "Shop", w = 340, h = 260 }
local list = win:add(ui.list { x = 0, y = 30, w = 308, h = 140 })
win:add(ui.button { x = 0, y = 182, w = 150, text = "Buy", on_click = function()
  nx.send("buy", list.selected)                  -- the server checks the money
end })

nx.on("key", function(k, down)
  if down and k == input.keynum("F7") then ui.toggle(win); return true end
end)
`;

export const PLUGINS_INI = `
; addons/xmod/configs/plugins.ini
admin.lua
admin_cmds.lua
welcome.lua
;nexus/nexus_lua_demo.lua   ; uncomment to try NexusScript
`;

export const METAMOD_INI = `
; addons/metamod/plugins.ini
linux addons/xmod/dlls/xmod_mm_i386.so
win32 addons/xmod/dlls/xmod_mm.dll
`;

export const CONSOLE = `
> xmod version      # version and build
> xmod check        # check every plugin without running it
> xmod reload       # rebuild the Lua state, run every plugin again
> xmod plugins      # list plugins (and why one is DISABLED)
`;

export const PHYS_FIRST = `
local P = require("physics")
P.want("models/w_backpack.mdl")            -- models you spawn are precached at the top

xmod.cmd.say("/bag", "", function(id)
  local r = P.aim(id, 300)                  -- what the player looks at
  if not r then return end
  local bag = P.prop("models/w_backpack.mdl", { r.pos[1], r.pos[2], r.pos[3] + 30 }, { mass = 15 })
  bag:push(0, 0, 300)                       -- throw it up
  bag:on_contact(function(self, other, speed)
    if speed > 300 then xmod.log("bonk at " .. math.floor(speed) .. " u/s") end
  end, 200)
end)

P.gravgun()                                 -- knife: right click grab, left click throw
P.on("ready", function()                    -- every map: its small crates become real objects
  local e = xmod.ent.find(0, "func_breakable")
  while e > 0 do pcall(P.from_entity, e, { mass = 25 }); e = xmod.ent.find(e, "func_breakable") end
end)
`.trim();

export const PHYS_JOINTS = `
local P = require("physics")

-- a seesaw: a plank on a hinge, +-20 degrees
local plank = P.box{ size = { 240, 40, 8 }, origin = { x, y, z + 30 }, mass = 50 }
P.hinge(plank, nil, { x, y, z + 30 }, { 0, 1, 0 }, { min = -20, max = 20 })

-- a sign hanging from a ball joint, a crate on a spring
local sign = P.box{ size = { 4, 48, 32 }, origin = { x, y + 150, z + 120 }, mass = 5 }
P.ball(sign, nil, { x, y + 150, z + 140 })
local crate = P.box{ size = 24, origin = { x, y - 150, z + 100 }, mass = 10 }
P.spring(crate, nil, { point2 = { x, y - 150, z + 180 }, frequency = 1.5 })

-- a weld that snaps under load
P.weld(heavy_box, nil, { break_force = 5000 }):on_break(function() xmod.log("snap!") end)

-- a door that swings open when shot
local door = P.from_entity(door_ent, { mass = 40 })
local hinge = P.hinge(door, nil, hinge_point, { 0, 0, 1 }, { min = 0, max = 100 })
door:on_shot(function() hinge:motor("velocity", 120, 3000) end)
`.trim();

export const PHYS_CAR = `
local P = require("physics")
P.want("models/mycars/buggy.mdl")

xmod.cmd.say("/car", "", function(id)
  local r = P.aim(id, 250); if not r then return end
  local car = P.vehicle{ origin = { r.pos[1], r.pos[2], r.pos[3] + 40 },
    model = "models/mycars/buggy.mdl", size = { 112, 56, 28 }, mass = 1100,
    torque = 600, gears = 5, four_wd = false }
  -- players look at it and press +use: W/S gas and brake, A/D steer, jump = handbrake
end)

P.on("vehicle", function(car, player, entered)
  xmod.msg.chat(player, entered and "Drive safe!" or "Bye!")
end)

-- wind, magnets, zero-g
P.field{ type = "wind", origin = pos, radius = 500, strength = 900, dir = { 1, 0, 0 } }
P.field{ type = "gravity", origin = pos, radius = 300, strength = 30, players = true }
P.explode(pos, 380, 45000)
`.trim();
