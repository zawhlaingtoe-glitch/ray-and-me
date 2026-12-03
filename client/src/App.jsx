            {selectedMemory.imageUrl?.toLowerCase().endsWith('.pdf') ? (
              <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5 text-center space-y-3">
                <FileText className="w-12 h-12 text-rose-500 mx-auto" />
                <p className="text-xs text-slate-600 font-medium">
                  This memory is a PDF file
                </p>
                <a
                  href={selectedMemory.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-semibold shadow hover:bg-sky-700 transition"
                >
                  Open & Read PDF <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              <img
                src={selectedMemory.imageUrl}
                alt={selectedMemory.title}
                className="w-full rounded-2xl max-h-64 object-cover"
              />
            )}
