@echo off
cd /d %~dp0
start "" http://localhost:4480
python tools\serve.py
