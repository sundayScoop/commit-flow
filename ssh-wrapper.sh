#!/usr/bin/env bash
# Very simple Git SSH signing wrapper for testing.
#
# Git runs this instead of ssh-keygen (when gpg.format=ssh):
#   sign:   ssh-wrapper.sh -Y sign -n git -f <user.signingkey> <datafile>
#           The data to sign is in <datafile>; the signature must be written to <datafile>.sig
#   verify: ssh-wrapper.sh -Y find-principals | verify | check-novalidate ...
#           (used by git log --show-signature, verify-commit; signed data on stdin)
#
# It logs each call, plus the data being signed, to /tmp/ssh-wrapper.log,
# then hands everything to the real ssh-keygen unchanged.

LOG=/tmp/ssh-wrapper.log

echo "=== $(date '+%F %T') called with: $*" >> "$LOG"

# When signing, the last argument is the file holding the data Git wants signed.
case " $* " in
  *" -Y sign "*) cat "${@: -1}" >> "$LOG" ;;
esac

echo "HI"

exec ssh-keygen "$@"
