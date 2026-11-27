# Fetch milestone_test.txt from the supplied server IP and print its HTTP status and size.

if [[ $# -ne 1 ]]; then
  echo "Usage: bash test_scripts/shared_utility/http_request.sh SERVER_IP" >&2
  exit 2
fi

curl --noproxy '*' --fail --show-error --max-time 10 \
  --write-out '\nHTTP %{http_code}, %{size_download} bytes\n' \
  "http://${1}:8000/milestone_test.txt"
