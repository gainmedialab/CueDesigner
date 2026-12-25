-- ShowCueDesigner grandMA3 watcher (optional, uncertified).
-- Import as a plugin, enable MA3 OSC send to the ShowCueDesigner listen
-- host/port, and run while Window → grandMA3 Sync… is open.
-- SCD owns timing; the desk owns looks. Not a certified live desk link.

local HOST = "127.0.0.1"
local PORT = 9000
local POOL = "ShowCueDesigner"
local SEQ_START = 1

local function send(address, ...)
  local args = { ... }
  local parts = { 'SendOSC 1 "' .. address .. '"' }
  for i = 1, #args do
    local v = args[i]
    if type(v) == "number" then
      parts[#parts + 1] = '"f" ' .. string.format("%.3f", v)
    else
      parts[#parts + 1] = '"s" "' .. tostring(v):gsub('"', "'") .. '"'
    end
  end
  Cmd(table.concat(parts, " "))
end

local function currentCue()
  local seq = GetObject("DataPool '" .. POOL .. "' Sequence " .. SEQ_START)
  if not seq then return end
  local cue = seq:Get("CurrentCue") or seq:Get("Cue")
  if cue then
    local no = tostring(cue:Get("No") or cue:Get("Index") or "")
    local name = tostring(cue:Get("Name") or "")
    send("/cuedesigner/ma3/watch/current", "Sequence " .. SEQ_START, no, name)
  end
end

function Main()
  Printf("ShowCueDesigner MA3 watcher — OSC " .. HOST .. ":" .. PORT .. " (uncertified)")
  while true do
    currentCue()
    coroutine.yield(0.5)
  end
end

return Main
