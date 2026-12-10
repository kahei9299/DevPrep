on run
	openDevPrep()
end run

on reopen
	openDevPrep()
end reopen

on openDevPrep()
	set launcherPath to read (path to resource "launcher-path.txt") as «class utf8»
	-- Redirect output so the background server cannot hold the applet's pipe open.
	do shell script "/bin/bash " & quoted form of launcherPath & " >/dev/null 2>&1"
end openDevPrep
